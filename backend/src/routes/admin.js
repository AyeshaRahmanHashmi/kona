import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { idParam, pageQuery, toApi } from '../utils/helpers.js';

const r = Router();
r.use(authenticate, requireRole('admin'));
const db = () => getDb();

r.get('/reports/summary', validate({ query: z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }) }), (req, res) => {
  const since = new Date(Date.now() - req.query.days * 86400000).toISOString();
  const d = db();
  res.json({
    days: req.query.days,
    totals: {
      users: d.prepare('SELECT COUNT(*) c FROM users').get().c,
      newUsers: d.prepare('SELECT COUNT(*) c FROM users WHERE created_at >= ?').get(since).c,
      bookings: d.prepare("SELECT COUNT(*) c FROM bookings WHERE status != 'cancelled' AND created_at >= ?").get(since).c,
      cancelled: d.prepare("SELECT COUNT(*) c FROM bookings WHERE status = 'cancelled' AND created_at >= ?").get(since).c,
      revenue: d.prepare("SELECT COALESCE(SUM(total),0) s FROM bookings WHERE status IN ('confirmed','completed') AND created_at >= ?").get(since).s,
    },
    daily: d.prepare(`SELECT substr(start_time,1,10) date, COUNT(*) bookings, COALESCE(SUM(total),0) revenue, COALESCE(SUM(hours),0) hours
      FROM bookings WHERE status IN ('confirmed','completed') AND start_time >= ? GROUP BY date ORDER BY date`).all(since),
    byZone: d.prepare(`SELECT sp.name space, COUNT(*) bookings, SUM(b.hours) hours, SUM(b.total) revenue
      FROM bookings b JOIN seats s ON s.id = b.seat_id JOIN spaces sp ON sp.id = s.space_id
      WHERE b.status IN ('confirmed','completed') AND b.start_time >= ? GROUP BY sp.id ORDER BY revenue DESC`).all(since),
    topMenuItems: d.prepare(`SELECT bi.name, SUM(bi.qty) qty, SUM(bi.qty * bi.price) revenue
      FROM booking_items bi JOIN bookings b ON b.id = bi.booking_id WHERE b.status != 'cancelled' AND b.created_at >= ?
      GROUP BY bi.name ORDER BY qty DESC LIMIT 10`).all(since),
  });
});

r.get('/audit-logs', validate({ query: pageQuery.extend({
  entity: z.string().max(40).optional(), action: z.string().max(60).optional(), actorId: z.coerce.number().int().optional(),
  from: z.string().datetime({ offset: true }).optional(), to: z.string().datetime({ offset: true }).optional(),
}) }), (req, res) => {
  const { page, limit, entity, action, actorId, from, to } = req.query;
  const where = [], params = [];
  if (entity) { where.push('entity = ?'); params.push(entity); }
  if (action) { where.push('action = ?'); params.push(action); }
  if (actorId) { where.push('actor_id = ?'); params.push(actorId); }
  if (from) { where.push('created_at >= ?'); params.push(from); }
  if (to) { where.push('created_at <= ?'); params.push(to); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db().prepare(`SELECT COUNT(*) c FROM audit_logs ${w}`).get(...params).c;
  const rows = db().prepare(`SELECT * FROM audit_logs ${w} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, limit, (page - 1) * limit)
    .map((x) => ({ ...toApi(x), meta: x.meta ? JSON.parse(x.meta) : null }));
  res.json({ data: rows, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
});

r.get('/messages', validate({ query: pageQuery.extend({ status: z.enum(['new', 'read', 'archived']).optional() }) }), (req, res) => {
  const { page, limit, status } = req.query;
  const w = status ? 'WHERE status = ?' : '';
  const p = status ? [status] : [];
  const total = db().prepare(`SELECT COUNT(*) c FROM messages ${w}`).get(...p).c;
  const rows = db().prepare(`SELECT * FROM messages ${w} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...p, limit, (page - 1) * limit);
  res.json({ data: rows.map((x) => toApi(x)), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
});

r.patch('/messages/:id', validate({ params: idParam, body: z.object({ status: z.enum(['new', 'read', 'archived']) }) }), (req, res) => {
  const info = db().prepare('UPDATE messages SET status = ? WHERE id = ?').run(req.body.status, req.params.id);
  if (!info.changes) throw notFound('Message not found');
  audit(req, 'update', 'message', req.params.id, req.body);
  res.json({ data: toApi(db().prepare('SELECT * FROM messages WHERE id = ?').get(req.params.id)) });
});

r.delete('/messages/:id', validate({ params: idParam }), (req, res) => {
  const info = db().prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  if (!info.changes) throw notFound('Message not found');
  audit(req, 'delete', 'message', req.params.id);
  res.status(204).end();
});

export default r;
