import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { authenticate, requireRole, isAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { forbidden, notFound } from '../utils/errors.js';
import { idParam, pageOf, pageQuery, nowIso } from '../utils/helpers.js';
import { getDb } from '../db/index.js';
import * as B from '../services/bookingService.js';

const r = Router();
const iso = z.string().datetime({ offset: true });

const createBody = z.object({
  seatId: z.number().int().positive(),
  startTime: iso,
  hours: z.number().int().min(1).max(8),
  items: z.array(z.object({ menuItemId: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).max(30).optional(),
  redeemPoints: z.boolean().optional(),
  userId: z.number().int().positive().optional(), // admins only
});

// Public: which seats are free for a time window (drives the floor map).
export const availabilityRouter = Router().get('/', validate({
  query: z.object({ startTime: iso, hours: z.coerce.number().int().min(1).max(8).default(1) }),
}), (req, res) => {
  const start = new Date(req.query.startTime);
  const end = new Date(start.getTime() + req.query.hours * 3600000);
  res.json({ data: B.seatAvailability(start.toISOString(), end.toISOString()) });
});

r.use(authenticate);

r.get('/', validate({ query: pageQuery.extend({
  status: z.enum(['confirmed', 'cancelled', 'completed', 'no_show']).optional(),
  seatId: z.coerce.number().int().optional(), userId: z.coerce.number().int().optional(),
  from: iso.optional(), to: iso.optional(),
}) }), (req, res) => {
  const { page, limit, userId, ...rest } = req.query;
  const { rows, total } = B.listBookings({
    ...rest, limit, offset: (page - 1) * limit,
    userId: isAdmin(req) ? userId : req.user.id, // members only ever see their own
  });
  res.json({ data: rows, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
});

r.post('/', validate({ body: createBody }), asyncHandler(async (req, res) => {
  const b = B.createBooking(req.user, req.body);
  audit(req, 'create', 'booking', b.id, { seat: b.seatLabel, start: b.startTime, hours: b.hours, total: b.total });
  res.status(201).json({ data: b, receipt: B.buildReceipt(b) });
}));

function ownOrAdmin(req) {
  const b = B.getBooking(req.params.id);
  if (!b) throw notFound('Booking not found');
  if (!isAdmin(req) && b.userId !== req.user.id) throw forbidden();
  return b;
}

r.get('/:id', validate({ params: idParam }), (req, res) => res.json({ data: ownOrAdmin(req) }));
r.get('/:id/receipt', validate({ params: idParam }), (req, res) => res.json({ data: B.buildReceipt(ownOrAdmin(req)) }));

r.patch('/:id/cancel', validate({ params: idParam }), (req, res) => {
  const b = B.cancelBooking(req.user, req.params.id);
  audit(req, 'cancel', 'booking', b.id);
  res.json({ data: b });
});

// Admin: mark completed / no_show, or remove a booking entirely.
r.patch('/:id', requireRole('admin'), validate({ params: idParam, body: z.object({ status: z.enum(['confirmed', 'completed', 'no_show']) }) }), (req, res) => {
  const info = getDb().prepare('UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?').run(req.body.status, nowIso(), req.params.id);
  if (!info.changes) throw notFound('Booking not found');
  audit(req, 'update', 'booking', req.params.id, req.body);
  res.json({ data: B.getBooking(req.params.id) });
});

r.delete('/:id', requireRole('admin'), validate({ params: idParam }), (req, res) => {
  const info = getDb().prepare('DELETE FROM bookings WHERE id = ?').run(req.params.id);
  if (!info.changes) throw notFound('Booking not found');
  audit(req, 'delete', 'booking', req.params.id);
  res.status(204).end();
});

export default r;
