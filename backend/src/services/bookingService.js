import { getDb } from '../db/index.js';
import { config } from '../config.js';
import { badRequest, conflict, notFound, forbidden, HttpError } from '../utils/errors.js';

const HOUR = 3600000;
const pad = (n, w = 2) => String(n).padStart(w, '0');
export const receiptNumber = (id) => `NK-${pad(id, 6)}`;

function rowToBooking(b, items) {
  return {
    id: b.id, number: receiptNumber(b.id), userId: b.user_id, userName: b.user_name, seatId: b.seat_id,
    seatLabel: b.seat_label, spaceName: b.space_name, hourlyRate: b.hourly_rate,
    startTime: b.start_time, endTime: b.end_time, hours: b.hours, status: b.status,
    subtotal: b.subtotal, discount: b.discount, tax: b.tax, total: b.total, createdAt: b.created_at,
    items: items.map((i) => ({ id: i.id, menuItemId: i.menu_item_id, name: i.name, price: i.price, qty: i.qty })),
  };
}

const BASE = `SELECT b.*, u.name user_name, s.label seat_label, sp.name space_name, sp.hourly_rate
  FROM bookings b JOIN users u ON u.id = b.user_id JOIN seats s ON s.id = b.seat_id JOIN spaces sp ON sp.id = s.space_id`;

export function getBooking(id) {
  const db = getDb();
  const b = db.prepare(`${BASE} WHERE b.id = ?`).get(id);
  if (!b) return null;
  return rowToBooking(b, db.prepare('SELECT * FROM booking_items WHERE booking_id = ?').all(id));
}

export function listBookings({ userId, status, seatId, from, to, limit, offset }) {
  const db = getDb();
  const where = [], params = [];
  if (userId) { where.push('b.user_id = ?'); params.push(userId); }
  if (status) { where.push('b.status = ?'); params.push(status); }
  if (seatId) { where.push('b.seat_id = ?'); params.push(seatId); }
  if (from) { where.push('b.start_time >= ?'); params.push(from); }
  if (to) { where.push('b.start_time <= ?'); params.push(to); }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare(`SELECT COUNT(*) c FROM bookings b ${w}`).get(...params).c;
  const rows = db.prepare(`${BASE} ${w} ORDER BY b.start_time DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  const itemStmt = db.prepare('SELECT * FROM booking_items WHERE booking_id = ?');
  return { rows: rows.map((b) => rowToBooking(b, itemStmt.all(b.id))), total };
}

/** Seats with an `available` flag for the window [startIso, endIso). */
export function seatAvailability(startIso, endIso) {
  return getDb().prepare(`
    SELECT s.id, s.label, s.x, s.y, s.space_id spaceId, sp.name spaceName, sp.hourly_rate hourlyRate,
      NOT EXISTS (SELECT 1 FROM bookings b WHERE b.seat_id = s.id AND b.status = 'confirmed'
                  AND b.start_time < ? AND b.end_time > ?) available
    FROM seats s JOIN spaces sp ON sp.id = s.space_id
    WHERE s.active = 1 AND sp.active = 1 ORDER BY s.id`).all(endIso, startIso)
    .map((r) => ({ ...r, available: !!r.available }));
}

function checkWindow(start, hours) {
  if (Number.isNaN(start.getTime())) throw badRequest('startTime is not a valid date');
  if (start.getTime() < Date.now()) throw badRequest('Start time must be in the future');
  if (start.getTime() > Date.now() + 90 * 86400000) throw badRequest('Bookings open up to 90 days ahead');
  const local = new Date(start.getTime() + config.utcOffsetMin * 60000);
  const mins = local.getUTCHours() * 60 + local.getUTCMinutes();
  if (mins < config.openHour * 60 || mins + hours * 60 > config.closeHour * 60) {
    throw new HttpError(422, `Bookings must fall between ${config.openHour}:00 and ${config.closeHour}:00 local time`, 'OUTSIDE_HOURS');
  }
}

export function createBooking(actor, input) {
  const db = getDb();
  const userId = actor.role === 'admin' && input.userId ? input.userId : actor.id;
  const start = new Date(input.startTime);
  checkWindow(start, input.hours);
  const startIso = start.toISOString();
  const endIso = new Date(start.getTime() + input.hours * HOUR).toISOString();

  const id = db.transaction(() => {
    const seat = db.prepare('SELECT s.*, sp.hourly_rate rate, sp.active sp_active FROM seats s JOIN spaces sp ON sp.id = s.space_id WHERE s.id = ?').get(input.seatId);
    if (!seat || !seat.active || !seat.sp_active) throw notFound('That seat is not available');
    const user = db.prepare('SELECT id, points FROM users WHERE id = ?').get(userId);
    if (!user) throw notFound('User not found');
    const clash = db.prepare("SELECT 1 FROM bookings WHERE seat_id = ? AND status = 'confirmed' AND start_time < ? AND end_time > ?").get(seat.id, endIso, startIso);
    if (clash) throw conflict('That seat is already booked for this time');
    const own = db.prepare("SELECT 1 FROM bookings WHERE user_id = ? AND status = 'confirmed' AND start_time < ? AND end_time > ?").get(userId, endIso, startIso);
    if (own) throw conflict('You already have a booking that overlaps this time');

    const lines = (input.items || []).map(({ menuItemId, qty }) => {
      const m = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(menuItemId);
      if (!m || !m.available) throw badRequest(`Menu item ${menuItemId} is not available`);
      return { menuItemId, name: m.name, price: m.price, qty };
    });
    const itemsTotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
    const subtotal = seat.rate * input.hours + itemsTotal;
    let discount = 0;
    if (input.redeemPoints) {
      if (user.points < config.redeemPoints) throw badRequest(`You need ${config.redeemPoints} points to redeem a free hour`);
      discount = seat.rate;
    }
    const tax = Math.round((subtotal - discount) * config.taxRate);
    const total = subtotal - discount + tax;
    const bid = db.prepare('INSERT INTO bookings(user_id, seat_id, start_time, end_time, hours, subtotal, discount, tax, total) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(userId, seat.id, startIso, endIso, input.hours, subtotal, discount, tax, total).lastInsertRowid;
    const ins = db.prepare('INSERT INTO booking_items(booking_id, menu_item_id, name, price, qty) VALUES (?,?,?,?,?)');
    lines.forEach((l) => ins.run(bid, l.menuItemId, l.name, l.price, l.qty));
    const ledger = db.prepare('INSERT INTO reward_ledger(user_id, points, reason, booking_id) VALUES (?,?,?,?)');
    const earned = config.pointsPerHour * input.hours;
    ledger.run(userId, earned, 'booking', bid);
    let delta = earned;
    if (input.redeemPoints) { ledger.run(userId, -config.redeemPoints, 'redeemed_free_hour', bid); delta -= config.redeemPoints; }
    db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(delta, userId);
    return bid;
  })();
  return getBooking(id);
}

export function cancelBooking(actor, id) {
  const db = getDb();
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  if (!b) throw notFound('Booking not found');
  if (actor.role !== 'admin' && b.user_id !== actor.id) throw forbidden();
  if (b.status !== 'confirmed') throw conflict(`Booking is already ${b.status}`);
  if (actor.role !== 'admin' && b.start_time <= new Date().toISOString()) throw badRequest('This booking has already started');
  db.transaction(() => {
    db.prepare("UPDATE bookings SET status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(id);
    const earned = db.prepare("SELECT COALESCE(SUM(points),0) p FROM reward_ledger WHERE booking_id = ?").get(id).p;
    if (earned) {
      db.prepare('INSERT INTO reward_ledger(user_id, points, reason, booking_id) VALUES (?,?,?,?)').run(b.user_id, -earned, 'booking_cancelled', id);
      db.prepare('UPDATE users SET points = MAX(0, points - ?) WHERE id = ?').run(earned, b.user_id);
    }
  })();
  return getBooking(id);
}

/** Printable receipt: structured lines plus a monospace text version. */
export function buildReceipt(b) {
  const rs = (n) => `Rs ${n.toLocaleString('en-US')}`;
  const lines = [{ label: `Seat ${b.seatLabel} (${b.spaceName}) x ${b.hours}h`, amount: b.hourlyRate * b.hours },
    ...b.items.map((i) => ({ label: `${i.name} x ${i.qty}`, amount: i.price * i.qty }))];
  if (b.discount) lines.push({ label: 'Free hour (points)', amount: -b.discount });
  const W = 38;
  const row = (l, r) => l.slice(0, W - r.length - 1).padEnd(W - r.length) + r;
  const text = [
    'NOOK STUDY CAFE'.padStart(26), `Receipt ${b.number}`.padStart(26), `${b.startTime.slice(0, 16).replace('T', ' ')} UTC`, '-'.repeat(W),
    ...lines.map((l) => row(l.label, rs(l.amount))), '-'.repeat(W),
    row('Tax', rs(b.tax)), row('TOTAL', rs(b.total)), '', `Status: ${b.status}`, 'Thank you. Stay as long as you like.',
  ].join('\n');
  return { number: b.number, bookingId: b.id, customer: b.userName, startTime: b.startTime, endTime: b.endTime, lines, tax: b.tax, total: b.total, status: b.status, text };
}
