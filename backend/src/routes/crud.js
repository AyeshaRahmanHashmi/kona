import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { validate } from '../middleware/validate.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { notFound } from '../utils/errors.js';
import { snake, toApi, idParam, pageQuery } from '../utils/helpers.js';

/**
 * Generic CRUD router. Gives you:
 *   GET /        list  (page, limit, q, sort, order, + exact-match filters)
 *   GET /:id     read
 *   POST /       create   (writeRoles only, audited)
 *   PATCH /:id   update   (writeRoles only, audited)
 *   DELETE /:id  delete   (writeRoles only, audited)
 * Reads are public unless `readRoles` is set. `readWhere(req)` can scope what each caller sees.
 */
export function crudRouter(o) {
  const {
    table, entity, create, bools = [], search = [], sortable = ['id'], filters = [],
    readWhere, readRoles, writeRoles = ['admin'], beforeCreate, beforeDelete,
  } = o;
  const update = create.partial().refine((d) => Object.keys(d).length > 0, 'Send at least one field to update');
  const listQuery = pageQuery.extend({
    q: z.string().max(100).optional(),
    sort: z.enum(sortable).default(sortable[0]),
    order: z.enum(['asc', 'desc']).default('asc'),
  }).passthrough();
  const readGuard = readRoles ? [authenticate, requireRole(...readRoles)] : [optionalAuth];
  const writeGuard = [authenticate, requireRole(...writeRoles)];
  const r = Router();
  const db = () => getDb();
  const val = (v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v);

  function scope(req, extraWhere = [], extraParams = []) {
    const where = [...extraWhere];
    const params = [...extraParams];
    const rw = readWhere?.(req);
    if (rw) { where.push(rw.sql); params.push(...(rw.params || [])); }
    return { where, params };
  }

  r.get('/', ...readGuard, validate({ query: listQuery }), (req, res) => {
    const { page, limit, q, sort, order } = req.query;
    const where = [];
    const params = [];
    for (const f of filters) {
      if (req.query[f] === undefined) continue;
      const v = req.query[f];
      where.push(`${snake(f)} = ?`);
      params.push(v === 'true' ? 1 : v === 'false' ? 0 : v);
    }
    if (q && search.length) {
      where.push('(' + search.map((s) => `${snake(s)} LIKE ?`).join(' OR ') + ')');
      search.forEach(() => params.push(`%${q}%`));
    }
    const sc = scope(req, where, params);
    const w = sc.where.length ? 'WHERE ' + sc.where.join(' AND ') : '';
    const total = db().prepare(`SELECT COUNT(*) c FROM ${table} ${w}`).get(...sc.params).c;
    const rows = db().prepare(`SELECT * FROM ${table} ${w} ORDER BY ${snake(sort)} ${order === 'desc' ? 'DESC' : 'ASC'} LIMIT ? OFFSET ?`)
      .all(...sc.params, limit, (page - 1) * limit);
    res.json({ data: rows.map((x) => toApi(x, bools)), meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  });

  r.get('/:id', ...readGuard, validate({ params: idParam }), (req, res) => {
    const sc = scope(req, ['id = ?'], [req.params.id]);
    const row = db().prepare(`SELECT * FROM ${table} WHERE ${sc.where.join(' AND ')}`).get(...sc.params);
    if (!row) throw notFound(`${entity} not found`);
    res.json({ data: toApi(row, bools) });
  });

  r.post('/', ...writeGuard, validate({ body: create }), asyncHandler(async (req, res) => {
    const data = { ...req.body };
    if (beforeCreate) await beforeCreate(req, data);
    const keys = Object.keys(data).filter((k) => data[k] !== undefined);
    const info = db().prepare(`INSERT INTO ${table} (${keys.map(snake).join(',')}) VALUES (${keys.map(() => '?').join(',')})`)
      .run(...keys.map((k) => val(data[k])));
    const row = db().prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid);
    audit(req, 'create', entity, row.id, data);
    res.status(201).json({ data: toApi(row, bools) });
  }));

  r.patch('/:id', ...writeGuard, validate({ params: idParam, body: update }), (req, res) => {
    const keys = Object.keys(req.body).filter((k) => req.body[k] !== undefined);
    const info = db().prepare(`UPDATE ${table} SET ${keys.map((k) => `${snake(k)} = ?`).join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`)
      .run(...keys.map((k) => val(req.body[k])), req.params.id);
    if (!info.changes) throw notFound(`${entity} not found`);
    audit(req, 'update', entity, req.params.id, req.body);
    res.json({ data: toApi(db().prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id), bools) });
  });

  r.delete('/:id', ...writeGuard, validate({ params: idParam }), asyncHandler(async (req, res) => {
    const row = db().prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!row) throw notFound(`${entity} not found`);
    if (beforeDelete) await beforeDelete(req, row);
    db().prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    audit(req, 'delete', entity, req.params.id, { snapshot: row });
    res.status(204).end();
  }));

  return r;
}
