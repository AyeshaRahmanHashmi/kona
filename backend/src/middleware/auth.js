import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../db/index.js';
import { unauthorized, forbidden } from '../utils/errors.js';

function load(req) {
  const h = req.get('authorization') || '';
  if (!h.startsWith('Bearer ')) return null;
  let payload;
  try {
    payload = jwt.verify(h.slice(7), config.jwtAccessSecret);
  } catch {
    throw unauthorized('Session expired. Please sign in again.');
  }
  const u = getDb().prepare('SELECT id, name, email, role, status FROM users WHERE id = ?').get(Number(payload.sub));
  if (!u || u.status !== 'active') throw unauthorized('Account is not active');
  return u;
}

/** Requires a valid access token. Sets req.user. */
export function authenticate(req, _res, next) {
  try {
    const u = load(req);
    if (!u) throw unauthorized();
    req.user = u;
    next();
  } catch (e) {
    next(e);
  }
}

/** Sets req.user when a token is present, otherwise continues anonymously. */
export function optionalAuth(req, _res, next) {
  try {
    req.user = load(req) || undefined;
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(forbidden());
export const isAdmin = (req) => req.user?.role === 'admin';
