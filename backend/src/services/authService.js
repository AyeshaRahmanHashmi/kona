import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { getDb } from '../db/index.js';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const hashPassword = (pw) => bcrypt.hash(pw, config.bcryptRounds);
export const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);
// Compared against when the email is unknown, so timing does not reveal which emails exist.
export const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 4);

export const signAccess = (u) =>
  jwt.sign({ role: u.role }, config.jwtAccessSecret, { subject: String(u.id), expiresIn: config.accessTtl });

export function issueRefresh(req, userId) {
  const raw = crypto.randomBytes(48).toString('base64url');
  const exp = new Date(Date.now() + config.refreshTtlDays * 86400000).toISOString();
  getDb()
    .prepare('INSERT INTO refresh_tokens(user_id, token_hash, expires_at, user_agent, ip) VALUES (?,?,?,?,?)')
    .run(userId, sha256(raw), exp, (req.get('user-agent') || '').slice(0, 200), req.ip ?? null);
  return raw;
}

export const COOKIE = 'nook_rt';
const cookieOpts = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: 'lax',
  path: '/api/auth',
});
export const setRefreshCookie = (res, raw) =>
  res.cookie(COOKIE, raw, { ...cookieOpts(), maxAge: config.refreshTtlDays * 86400000 });
export const clearRefreshCookie = (res) => res.clearCookie(COOKIE, cookieOpts());

export const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, status: u.status,
  planId: u.plan_id ?? null, points: u.points ?? 0, createdAt: u.created_at,
});

export const revokeAllRefresh = (userId) =>
  getDb().prepare("UPDATE refresh_tokens SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE user_id = ? AND revoked_at IS NULL").run(userId);
