import { getDb } from './index.js';
import { hashPassword } from '../services/authService.js';
import { fileURLToPath } from 'node:url';

export async function seed({ reset = false } = {}) {
  const db = getDb();
  if (reset) {
    db.pragma('foreign_keys = OFF');
    for (const t of ['audit_logs', 'messages', 'reward_ledger', 'booking_items', 'bookings', 'event_rsvps', 'events', 'posts', 'menu_items', 'seats', 'spaces', 'refresh_tokens', 'password_resets', 'users', 'plans'])
      db.prepare(`DELETE FROM ${t}`).run();
    db.pragma('foreign_keys = ON');
  }
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c) return { skipped: true };
  const env = process.env;
  const accounts = [
    ['Nook Admin', env.SEED_ADMIN_EMAIL || 'admin@nook.test', env.SEED_ADMIN_PASSWORD || 'Admin123!', 'admin'],
    ['Demo Member', env.SEED_MEMBER_EMAIL || 'member@nook.test', env.SEED_MEMBER_PASSWORD || 'Member123!', 'member'],
  ];
  const hashed = await Promise.all(accounts.map((a) => hashPassword(a[2])));
  db.transaction(() => {
    accounts.forEach((a, i) => db.prepare('INSERT INTO users(name, email, password_hash, role) VALUES (?,?,?,?)').run(a[0], a[1].toLowerCase(), hashed[i], a[3]));
    const space = db.prepare('INSERT INTO spaces(name, description, hourly_rate) VALUES (?,?,?)');
    const seat = db.prepare('INSERT INTO seats(space_id, label, x, y) VALUES (?,?,?,?)');
    const w = space.run('Window bar', 'Daylight, a long counter and the best outlets.', 250).lastInsertRowid;
    const q = space.run('Quiet bench', 'Low voices only. Ideal for reading and writing.', 150).lastInsertRowid;
    const t = space.run('Group tables', 'Round tables for four.', 200).lastInsertRowid;
    for (let i = 0; i < 6; i++) { seat.run(w, `W${i + 1}`, 70 + i * 92, 66); seat.run(q, `Q${i + 1}`, 70 + i * 92, 300); }
    [[130, 185], [300, 185], [470, 185]].forEach(([cx, cy], n) =>
      [[0, -52], [52, 0], [0, 52], [-52, 0]].forEach(([dx, dy], k) => seat.run(t, `T${n + 1}-${k + 1}`, cx + dx, cy + dy)));
    const m = db.prepare('INSERT INTO menu_items(name, category, price) VALUES (?,?,?)');
    [['Flat white', 'coffee', 320], ['Cardamom chai', 'tea', 280], ['Cold brew', 'coffee', 360], ['Matcha latte', 'tea', 380],
      ['Toasted sandwich', 'food', 450], ['Almond croissant', 'food', 300], ['Lemon cake slice', 'food', 340], ['Fruit cup', 'food', 260]].forEach((x) => m.run(...x));
    const p = db.prepare('INSERT INTO plans(name, price_monthly, description, hours_included) VALUES (?,?,?,?)');
    p.run('Drop-in', 0, 'Pay per hour. No commitment.', 0);
    p.run('Regular', 4500, '20 hours a month and a free drink each visit.', 20);
    p.run('Scholar', 9000, 'Unlimited hours, a reserved locker and double rewards.', 999);
    const e = db.prepare('INSERT INTO events(title, description, starts_at, capacity) VALUES (?,?,?,?)');
    e.run('Silent Sprint', 'Two hours of focus, then tea.', '2026-12-18T13:00:00.000Z', 20);
    e.run('Book Swap', 'Bring one, take one.', '2026-12-27T10:00:00.000Z', 30);
    const po = db.prepare('INSERT INTO posts(title, slug, body, published, author_id) VALUES (?,?,?,?,1)');
    po.run('Deep work habits', 'deep-work-habits', 'Short sessions, long breaks, one clear goal.', 1);
    po.run('Exam week guide', 'exam-week-guide', 'How to plan the last seven days.', 1);
    po.run('Draft: new menu', 'draft-new-menu', 'Not public yet.', 0);
  })();
  return { skipped: false, accounts: accounts.map((a) => ({ email: a[1], password: a[2], role: a[3] })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const res = await seed({ reset: process.argv.includes('--reset') });
  console.log(res.skipped ? 'Database already has users. Use `npm run seed:reset` to wipe and reseed.' : 'Seeded. Sign in with:\n' + res.accounts.map((a) => `  ${a.role}: ${a.email} / ${a.password}`).join('\n'));
}
