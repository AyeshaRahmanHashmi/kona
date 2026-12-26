import { Router } from 'express';
import { z } from 'zod';
import { crudRouter } from './crud.js';
import { getDb } from '../db/index.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { audit } from '../utils/audit.js';
import { conflict, notFound } from '../utils/errors.js';
import { idParam } from '../utils/helpers.js';

const admin = (req) => req.user?.role === 'admin';
const activeOnly = (col) => (req) => (admin(req) ? null : { sql: `${col} = 1` });
const money = z.number().int().min(0).max(10_000_000);

export const spaces = crudRouter({
  table: 'spaces', entity: 'space', bools: ['active'], search: ['name', 'description'], sortable: ['id', 'name', 'hourlyRate'], filters: ['active'],
  readWhere: activeOnly('active'),
  create: z.object({ name: z.string().trim().min(1).max(80), description: z.string().max(1000).optional(), hourlyRate: money, active: z.boolean().optional() }),
});

export const seats = crudRouter({
  table: 'seats', entity: 'seat', bools: ['active'], search: ['label'], sortable: ['id', 'label'], filters: ['spaceId', 'active'],
  readWhere: activeOnly('active'),
  create: z.object({ spaceId: z.number().int().positive(), label: z.string().trim().min(1).max(20), x: z.number().optional(), y: z.number().optional(), active: z.boolean().optional() }),
});

export const menu = crudRouter({
  table: 'menu_items', entity: 'menu_item', bools: ['available'], search: ['name', 'category'], sortable: ['id', 'name', 'price', 'category'], filters: ['category', 'available'],
  readWhere: activeOnly('available'),
  create: z.object({ name: z.string().trim().min(1).max(100), category: z.string().trim().max(40).optional(), price: money, available: z.boolean().optional() }),
});

export const plans = crudRouter({
  table: 'plans', entity: 'plan', search: ['name'], sortable: ['id', 'priceMonthly'],
  create: z.object({ name: z.string().trim().min(1).max(60), priceMonthly: money, description: z.string().max(500).optional(), hoursIncluded: z.number().int().min(0).max(1000).optional() }),
});
plans.post('/:id/subscribe', authenticate, validate({ params: idParam }), (req, res) => {
  const db = getDb();
  if (!db.prepare('SELECT 1 FROM plans WHERE id = ?').get(req.params.id)) throw notFound('Plan not found');
  db.prepare("UPDATE users SET plan_id = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(req.params.id, req.user.id);
  audit(req, 'subscribe', 'plan', req.params.id);
  res.json({ planId: Number(req.params.id) });
});

export const events = crudRouter({
  table: 'events', entity: 'event', search: ['title', 'description'], sortable: ['startsAt', 'id', 'title'],
  create: z.object({ title: z.string().trim().min(1).max(120), description: z.string().max(2000).optional(), startsAt: z.string().datetime({ offset: true }), capacity: z.number().int().min(1).max(1000).optional(), location: z.string().max(120).optional() }),
});
events.post('/:id/rsvp', authenticate, validate({ params: idParam }), (req, res) => {
  const db = getDb();
  const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!ev) throw notFound('Event not found');
  const count = db.prepare('SELECT COUNT(*) c FROM event_rsvps WHERE event_id = ?').get(ev.id).c;
  if (count >= ev.capacity) throw conflict('This event is full');
  const info = db.prepare('INSERT OR IGNORE INTO event_rsvps(event_id, user_id) VALUES (?,?)').run(ev.id, req.user.id);
  if (info.changes) audit(req, 'rsvp', 'event', ev.id);
  res.status(201).json({ going: true, spotsLeft: ev.capacity - count - (info.changes ? 1 : 0) });
});
events.delete('/:id/rsvp', authenticate, validate({ params: idParam }), (req, res) => {
  getDb().prepare('DELETE FROM event_rsvps WHERE event_id = ? AND user_id = ?').run(req.params.id, req.user.id);
  audit(req, 'cancel_rsvp', 'event', req.params.id);
  res.status(204).end();
});

export const posts = crudRouter({
  table: 'posts', entity: 'post', bools: ['published'], search: ['title', 'body'], sortable: ['id', 'createdAt', 'title'], filters: ['published'],
  readWhere: activeOnly('published'),
  beforeCreate: (req, data) => { data.authorId = req.user.id; },
  create: z.object({ title: z.string().trim().min(1).max(160), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers and dashes only').max(100), body: z.string().max(50000).optional(), published: z.boolean().optional() }),
});
