import { Router } from 'express';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb } from '../db/index.js';
import { config } from '../config.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { HttpError, unauthorized, badRequest, conflict } from '../utils/errors.js';
import * as A from '../services/authService.js';
import { sendMail } from '../services/mailer.js';

export const password = z
  .string().min(8, 'At least 8 characters').max(72, 'At most 72 characters')
  .regex(/[A-Za-z]/, 'Include a letter').regex(/[0-9]/, 'Include a number');
const email = z.string().trim().toLowerCase().email().max(200);
const name = z.string().trim().min(1).max(80);

const r = Router();
const now = () => new Date().toISOString();

async function startSession(req, res, user) {
  A.setRefreshCookie(res, A.issueRefresh(req, user.id));
  return { accessToken: A.signAccess(user), user: A.publicUser(user) };
}

r.post('/register', authLimiter, validate({ body: z.object({ name, email, password }) }), asyncHandler(async (req, res) => {
  const db = getDb();
  const { name: n, email: e, password: p } = req.body;
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(e)) throw conflict('An account with this email already exists');
  const id = db.prepare('INSERT INTO users(name, email, password_hash) VALUES (?,?,?)').run(n, e, await A.hashPassword(p)).lastInsertRowid;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  audit(req, 'register', 'user', id, null, user);
  res.status(201).json(await startSession(req, res, user));
}));

r.post('/login', authLimiter, validate({ body: z.object({ email, password: z.string().min(1).max(200) }) }), asyncHandler(async (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email);
  if (user?.locked_until && user.locked_until > now()) {
    audit(req, 'login_blocked_locked', 'user', user.id, null, user);
    throw new HttpError(423, 'Too many failed attempts. Try again later.', 'ACCOUNT_LOCKED');
  }
  const ok = await A.checkPassword(req.body.password, user?.password_hash || A.DUMMY_HASH);
  if (!user || !ok) {
    if (user) {
      const fails = user.failed_logins + 1;
      const lock = fails >= config.maxLoginAttempts ? new Date(Date.now() + config.lockMinutes * 60000).toISOString() : null;
      db.prepare('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?').run(lock ? 0 : fails, lock, user.id);
      audit(req, 'login_failed', 'user', user.id, { fails, locked: !!lock }, user);
    }
    throw unauthorized('Email or password is incorrect');
  }
  if (user.status !== 'active') throw new HttpError(403, 'This account is suspended', 'SUSPENDED');
  db.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(now(), user.id);
  audit(req, 'login', 'user', user.id, null, user);
  res.json(await startSession(req, res, user));
}));

r.post('/refresh', asyncHandler(async (req, res) => {
  const db = getDb();
  const raw = req.cookies?.[A.COOKIE];
  if (!raw) throw unauthorized('No session');
  const row = db.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?').get(A.sha256(raw));
  if (!row) { A.clearRefreshCookie(res); throw unauthorized('Invalid session'); }
  if (row.revoked_at) {
    // A rotated token was presented again: assume theft, end every session for this user.
    A.revokeAllRefresh(row.user_id);
    audit(req, 'refresh_reuse_detected', 'user', row.user_id, null, { id: row.user_id });
    A.clearRefreshCookie(res);
    throw unauthorized('Session is no longer valid');
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);
  if (row.expires_at < now() || !user || user.status !== 'active') { A.clearRefreshCookie(res); throw unauthorized('Session expired'); }
  db.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE id = ?').run(now(), row.id);
  res.json(await startSession(req, res, user));
}));

r.post('/logout', asyncHandler(async (req, res) => {
  const raw = req.cookies?.[A.COOKIE];
  if (raw) getDb().prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').run(now(), A.sha256(raw));
  A.clearRefreshCookie(res);
  res.status(204).end();
}));

r.post('/logout-all', authenticate, asyncHandler(async (req, res) => {
  A.revokeAllRefresh(req.user.id);
  A.clearRefreshCookie(res);
  audit(req, 'logout_all', 'user', req.user.id);
  res.status(204).end();
}));

r.get('/me', authenticate, (req, res) => {
  const u = getDb().prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: A.publicUser(u) });
});

r.patch('/me', authenticate, validate({ body: z.object({ name }) }), (req, res) => {
  getDb().prepare("UPDATE users SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(req.body.name, req.user.id);
  audit(req, 'update_profile', 'user', req.user.id);
  const u = getDb().prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: A.publicUser(u) });
});

r.post('/change-password', authenticate, validate({ body: z.object({ currentPassword: z.string().min(1), newPassword: password }) }), asyncHandler(async (req, res) => {
  const db = getDb();
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!(await A.checkPassword(req.body.currentPassword, u.password_hash))) throw badRequest('Current password is incorrect');
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(await A.hashPassword(req.body.newPassword), u.id);
  A.revokeAllRefresh(u.id);
  audit(req, 'change_password', 'user', u.id);
  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id);
  res.json(await startSession(req, res, fresh));
}));

r.post('/forgot', authLimiter, validate({ body: z.object({ email }) }), asyncHandler(async (req, res) => {
  const db = getDb();
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(req.body.email);
  if (u) {
    const raw = crypto.randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO password_resets(user_id, token_hash, expires_at) VALUES (?,?,?)')
      .run(u.id, A.sha256(raw), new Date(Date.now() + 3600000).toISOString());
    await sendMail({ to: u.email, subject: 'Reset your Nook password', text: `${config.clientOrigin}/reset-password?token=${raw}` });
    audit(req, 'password_reset_requested', 'user', u.id, null, u);
  }
  // Same answer whether or not the email exists.
  res.json({ message: 'If that email has an account, a reset link is on its way.' });
}));

r.post('/reset', authLimiter, validate({ body: z.object({ token: z.string().min(10), password }) }), asyncHandler(async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(A.sha256(req.body.token));
  if (!row || row.used_at || row.expires_at < now()) throw badRequest('This reset link is invalid or has expired');
  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL WHERE id = ?').run(bcryptSync(req.body.password), row.user_id);
    db.prepare('UPDATE password_resets SET used_at = ? WHERE id = ?').run(now(), row.id);
  })();
  A.revokeAllRefresh(row.user_id);
  audit(req, 'password_reset_done', 'user', row.user_id, null, { id: row.user_id });
  res.json({ message: 'Password updated. You can sign in now.' });
}));

import bcrypt from 'bcryptjs';
const bcryptSync = (p) => bcrypt.hashSync(p, config.bcryptRounds);

export default r;
