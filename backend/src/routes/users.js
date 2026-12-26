import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { notFound, badRequest, conflict } from '../utils/errors.js';
import { idParam, pageQuery, nowIso } from '../utils/helpers.js';
import { publicUser, hashPassword, revokeAllRefresh } from '../services/authService.js';
import { password } from './auth.js';

const r = Router();
r.use(authenticate, requireRole('admin'));
const db = () => getDb();
const adminCount = () => db().prepare("SELECT COUNT(*) c FROM users WHERE role = 'admin' AND status = 'active'").get().c;

r.get('/', validate({ query: pageQuery.extend({
  q: z.string().max(100).optional(), role: z.enum(['member', 'admin']).optional(), status: z.enum(['active', 'suspended']).optional(),
}) }), (req, res) => {
  const { page, limit, q, role, status } = req.query;
  const where = [], params = [];
  if (q) { where.push('(name LIKE ? OR email LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (role) { where.push('role = ?'); params.push(role); }
  if (status) { where.push('status = ?'); params.push(status); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db().prepare(`SELECT COUNT(*) c FROM users ${w}`).get(...params).c;
  const rows = db().prepare(`SELECT * FROM users ${w} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, limit, (page - 1) * limit);
  res.json({ data: rows.map(publicUser), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
});

r.get('/:id', validate({ params: idParam }), (req, res) => {
  const u = db().prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) throw notFound('User not found');
  res.json({ data: publicUser(u) });
});

r.post('/', validate({ body: z.object({
  name: z.string().trim().min(1).max(80), email: z.string().trim().toLowerCase().email(), password,
  role: z.enum(['member', 'admin']).default('member'),
}) }), asyncHandler(async (req, res) => {
  if (db().prepare('SELECT 1 FROM users WHERE email = ?').get(req.body.email)) throw conflict('Email already in use');
  const { name, email, role } = req.body;
  const id = db().prepare('INSERT INTO users(name, email, password_hash, role) VALUES (?,?,?,?)').run(name, email, await hashPassword(req.body.password), role).lastInsertRowid;
  audit(req, 'create', 'user', id, { email, role });
  res.status(201).json({ data: publicUser(db().prepare('SELECT * FROM users WHERE id = ?').get(id)) });
}));

r.patch('/:id', validate({ params: idParam, body: z.object({
  name: z.string().trim().min(1).max(80), role: z.enum(['member', 'admin']), status: z.enum(['active', 'suspended']),
  planId: z.number().int().positive().nullable(),
}).partial().refine((d) => Object.keys(d).length, 'Send at least one field') }), (req, res) => {
  const u = db().prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) throw notFound('User not found');
  const demoting = u.role === 'admin' && ((req.body.role && req.body.role !== 'admin') || req.body.status === 'suspended');
  if (demoting && (u.id === req.user.id || adminCount() <= 1)) throw badRequest('You cannot remove the last active admin, or yourself');
  const map = { name: 'name', role: 'role', status: 'status', planId: 'plan_id' };
  const keys = Object.keys(req.body);
  db().prepare(`UPDATE users SET ${keys.map((k) => `${map[k]} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
    .run(...keys.map((k) => req.body[k]), nowIso(), u.id);
  if (req.body.status === 'suspended') revokeAllRefresh(u.id);
  audit(req, 'update', 'user', u.id, req.body);
  res.json({ data: publicUser(db().prepare('SELECT * FROM users WHERE id = ?').get(u.id)) });
});

r.delete('/:id', validate({ params: idParam }), (req, res) => {
  const u = db().prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) throw notFound('User not found');
  if (u.id === req.user.id || (u.role === 'admin' && adminCount() <= 1)) throw badRequest('You cannot delete yourself or the last admin');
  db().prepare('DELETE FROM users WHERE id = ?').run(u.id); // FK error -> 409 if they have bookings; suspend instead
  audit(req, 'delete', 'user', u.id, { email: u.email });
  res.status(204).end();
});

export default r;
