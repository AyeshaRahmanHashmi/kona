process.env.NODE_ENV = 'test';
process.env.DB_FILE = ':memory:';
process.env.BCRYPT_ROUNDS = '4';

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

let server, base;
const { createApp } = await import('../src/app.js');
const { seed } = await import('../src/db/seed.js');

before(async () => {
  await seed();
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

async function call(method, path, { body, token, cookie } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }), ...(cookie && { cookie }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: res.headers.get('set-cookie')?.split(';')[0] };
}
const login = (email, password) => call('POST', '/auth/login', { body: { email, password } });
const future = (days, hourUtc) => { const d = new Date(Date.now() + days * 86400000); d.setUTCHours(hourUtc, 0, 0, 0); return d.toISOString(); };

test('health and unknown routes', async () => {
  assert.equal((await call('GET', '/health')).status, 200);
  assert.equal((await call('GET', '/nope')).status, 404);
});

test('register validates input and rejects duplicates', async () => {
  const bad = await call('POST', '/auth/register', { body: { name: 'A', email: 'nope', password: 'short' } });
  assert.equal(bad.status, 422);
  assert.ok(bad.body.error.details.length >= 2);
  const ok = await call('POST', '/auth/register', { body: { name: 'Sara', email: 'sara@x.com', password: 'Passw0rdX' } });
  assert.equal(ok.status, 201);
  assert.ok(ok.body.accessToken && ok.cookie);
  assert.equal((await call('POST', '/auth/register', { body: { name: 'Sara', email: 'SARA@x.com', password: 'Passw0rdX' } })).status, 409);
});

test('login, wrong password, me, and role gating', async () => {
  assert.equal((await login('member@nook.test', 'wrong-pass1')).status, 401);
  const m = await login('member@nook.test', 'Member123!');
  assert.equal(m.status, 200);
  assert.equal((await call('GET', '/auth/me', { token: m.body.accessToken })).body.user.role, 'member');
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/users', { token: m.body.accessToken })).status, 403);
  const a = await login('admin@nook.test', 'Admin123!');
  assert.equal((await call('GET', '/users', { token: a.body.accessToken })).status, 200);
});

test('account locks after repeated failures', async () => {
  await call('POST', '/auth/register', { body: { name: 'Lock', email: 'lock@x.com', password: 'Passw0rdX' } });
  for (let i = 0; i < 5; i++) await login('lock@x.com', 'bad-pass-1');
  assert.equal((await login('lock@x.com', 'Passw0rdX')).status, 423);
});

test('refresh rotates tokens and detects reuse', async () => {
  const l = await login('member@nook.test', 'Member123!');
  const r1 = await call('POST', '/auth/refresh', { cookie: l.cookie });
  assert.equal(r1.status, 200);
  assert.notEqual(r1.cookie, l.cookie);
  const reuse = await call('POST', '/auth/refresh', { cookie: l.cookie });
  assert.equal(reuse.status, 401);
  assert.equal((await call('POST', '/auth/refresh', { cookie: r1.cookie })).status, 401); // family revoked
});

test('admin CRUD on spaces with public visibility rules', async () => {
  const a = (await login('admin@nook.test', 'Admin123!')).body.accessToken;
  const created = await call('POST', '/spaces', { token: a, body: { name: 'Loft', hourlyRate: 300, active: false } });
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal((await call('GET', `/spaces/${id}`)).status, 404); // inactive hidden from public
  assert.equal((await call('GET', `/spaces/${id}`, { token: a })).status, 200);
  const upd = await call('PATCH', `/spaces/${id}`, { token: a, body: { active: true, hourlyRate: 320 } });
  assert.equal(upd.body.data.hourlyRate, 320);
  assert.equal((await call('GET', `/spaces/${id}`)).status, 200);
  assert.equal((await call('POST', '/spaces', { body: { name: 'X', hourlyRate: 1 } })).status, 401);
  assert.equal((await call('DELETE', `/spaces/${id}`, { token: a })).status, 204);
  const list = await call('GET', '/spaces?limit=2&sort=hourlyRate&order=desc');
  assert.equal(list.body.data.length, 2);
  assert.equal(list.body.meta.total, 3);
});

test('unpublished posts are hidden from the public', async () => {
  const pub = await call('GET', '/posts');
  assert.equal(pub.body.meta.total, 2);
  const a = (await login('admin@nook.test', 'Admin123!')).body.accessToken;
  assert.equal((await call('GET', '/posts', { token: a })).body.meta.total, 3);
});

test('booking: availability, conflict, receipt, cancel, points', async () => {
  const m = (await login('member@nook.test', 'Member123!')).body.accessToken;
  const other = (await call('POST', '/auth/register', { body: { name: 'Zed', email: 'zed@x.com', password: 'Passw0rdX' } })).body.accessToken;
  const startTime = future(3, 6); // 11:00 local (UTC+5)
  const av = await call('GET', `/availability?startTime=${encodeURIComponent(startTime)}&hours=2`);
  assert.equal(av.body.data.length, 24);
  const seat = av.body.data.find((s) => s.label === 'W1');
  assert.ok(seat.available);

  const b = await call('POST', '/bookings', { token: m, body: { seatId: seat.id, startTime, hours: 2, items: [{ menuItemId: 1, qty: 2 }] } });
  assert.equal(b.status, 201);
  assert.equal(b.body.data.subtotal, 250 * 2 + 320 * 2);
  assert.equal(b.body.data.total, Math.round(1140 * 1.08));
  assert.match(b.body.receipt.text, /TOTAL/);

  assert.equal((await call('POST', '/bookings', { token: other, body: { seatId: seat.id, startTime, hours: 1 } })).status, 409);
  const av2 = await call('GET', `/availability?startTime=${encodeURIComponent(startTime)}&hours=1`);
  assert.equal(av2.body.data.find((s) => s.label === 'W1').available, false);

  assert.equal((await call('POST', '/bookings', { token: m, body: { seatId: seat.id, startTime: future(3, 20), hours: 1 } })).status, 422); // after closing
  assert.equal((await call('POST', '/bookings', { token: m, body: { seatId: seat.id, startTime: future(-1, 6), hours: 1 } })).status, 400); // in the past

  assert.equal((await call('GET', `/bookings/${b.body.data.id}`, { token: other })).status, 403);
  assert.equal((await call('GET', `/bookings/${b.body.data.id}/receipt`, { token: m })).status, 200);
  assert.equal((await call('GET', '/bookings', { token: other })).body.meta.total, 0);

  const pts = await call('GET', '/rewards', { token: m });
  assert.equal(pts.body.points, 20);
  const c = await call('PATCH', `/bookings/${b.body.data.id}/cancel`, { token: m });
  assert.equal(c.body.data.status, 'cancelled');
  assert.equal((await call('GET', '/rewards', { token: m })).body.points, 0);
  assert.equal((await call('PATCH', `/bookings/${b.body.data.id}/cancel`, { token: m })).status, 409);
});

test('audit logs and reports are admin-only and populated', async () => {
  const m = (await login('member@nook.test', 'Member123!')).body.accessToken;
  const a = (await login('admin@nook.test', 'Admin123!')).body.accessToken;
  assert.equal((await call('GET', '/admin/audit-logs', { token: m })).status, 403);
  const logs = await call('GET', '/admin/audit-logs?entity=booking', { token: a });
  assert.ok(logs.body.meta.total >= 2);
  assert.ok(logs.body.data.some((l) => l.action === 'cancel'));
  const rep = await call('GET', '/admin/reports/summary?days=30', { token: a });
  assert.equal(rep.status, 200);
  assert.ok('totals' in rep.body);
});

test('contact form stores a message for admins', async () => {
  assert.equal((await call('POST', '/contact', { body: { name: 'Ali', email: 'ali@x.com', body: 'Do you have parking?' } })).status, 201);
  const a = (await login('admin@nook.test', 'Admin123!')).body.accessToken;
  assert.equal((await call('GET', '/admin/messages?status=new', { token: a })).body.meta.total, 1);
});

test('admin cannot demote or delete themselves', async () => {
  const a = await login('admin@nook.test', 'Admin123!');
  const id = a.body.user.id;
  assert.equal((await call('PATCH', `/users/${id}`, { token: a.body.accessToken, body: { role: 'member' } })).status, 400);
  assert.equal((await call('DELETE', `/users/${id}`, { token: a.body.accessToken })).status, 400);
});
