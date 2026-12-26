import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { config } from '../config.js';
import { toApi, pageQuery } from '../utils/helpers.js';

const r = Router();
r.use(authenticate);

r.get('/', validate({ query: pageQuery }), (req, res) => {
  const db = getDb();
  const { page, limit } = req.query;
  const points = db.prepare('SELECT points FROM users WHERE id = ?').get(req.user.id).points;
  const ledger = db.prepare('SELECT * FROM reward_ledger WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(req.user.id, limit, (page - 1) * limit);
  res.json({ points, redeemAt: config.redeemPoints, ledger: ledger.map((x) => toApi(x)) });
});

// Admin: manual correction (goodwill points, fixes). Audited.
r.post('/adjust', requireRole('admin'), validate({ body: z.object({
  userId: z.number().int().positive(), points: z.number().int().min(-10000).max(10000).refine((n) => n !== 0), reason: z.string().trim().min(3).max(200),
}) }), (req, res) => {
  const db = getDb();
  const { userId, points, reason } = req.body;
  if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId)) throw notFound('User not found');
  db.transaction(() => {
    db.prepare('INSERT INTO reward_ledger(user_id, points, reason) VALUES (?,?,?)').run(userId, points, `admin: ${reason}`);
    db.prepare('UPDATE users SET points = MAX(0, points + ?) WHERE id = ?').run(points, userId);
  })();
  audit(req, 'adjust_points', 'user', userId, { points, reason });
  res.json({ points: db.prepare('SELECT points FROM users WHERE id = ?').get(userId).points });
});

export default r;
