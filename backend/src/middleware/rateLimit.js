import rateLimit from 'express-rate-limit';
import { config } from '../config.js';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
    skip: () => config.isTest,
    handler: (_req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message } }),
  });

export const globalLimiter = make(60_000, 300, 'Too many requests. Slow down a little.');
export const authLimiter = make(15 * 60_000, 30, 'Too many attempts. Try again in a few minutes.');
export const publicWriteLimiter = make(60 * 60_000, 20, 'Too many submissions. Try again later.');
