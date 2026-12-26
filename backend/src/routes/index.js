import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { publicWriteLimiter, authLimiter } from '../middleware/rateLimit.js';
import { audit } from '../utils/audit.js';
import auth from './auth.js';
import users from './users.js';
import bookings, { availabilityRouter } from './bookings.js';
import rewards from './rewards.js';
import admin from './admin.js';
import { spaces, seats, menu, plans, events, posts } from './resources.js';

const api = Router();

api.get('/health', (_req, res) => {
  getDb().prepare('SELECT 1').get();
  res.json({ status: 'ok', uptime: Math.round(process.uptime()), time: new Date().toISOString() });
});

api.post('/contact', publicWriteLimiter, validate({ body: z.object({
  name: z.string().trim().min(1).max(80), email: z.string().trim().email().max(200), body: z.string().trim().min(5).max(3000),
}) }), (req, res) => {
  const { name, email, body } = req.body;
  const id = getDb().prepare('INSERT INTO messages(name, email, body) VALUES (?,?,?)').run(name, email, body).lastInsertRowid;
  audit(req, 'create', 'message', id, { email });
  res.status(201).json({ message: 'Thanks, we got your message.' });
});

api.use('/auth', auth);
api.use('/users', users);
api.use('/spaces', spaces);
api.use('/seats', seats);
api.use('/menu', menu);
api.use('/plans', plans);
api.use('/events', events);
api.use('/posts', posts);
api.use('/availability', availabilityRouter);
api.use('/bookings', bookings);
api.use('/rewards', rewards);
api.use('/admin', admin);

export default api;
