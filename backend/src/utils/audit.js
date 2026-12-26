import { getDb } from '../db/index.js';

/** Record a business action. Never throws: logging must not break a request. */
export function audit(req, action, entity, entityId = null, meta = null, actor = null) {
  try {
    const a = actor || req?.user || {};
    getDb()
      .prepare('INSERT INTO audit_logs(actor_id, actor_email, action, entity, entity_id, meta, ip, request_id) VALUES (?,?,?,?,?,?,?,?)')
      .run(a.id ?? null, a.email ?? null, action, entity, entityId == null ? null : String(entityId), meta ? JSON.stringify(meta) : null, req?.ip ?? null, req?.id ? String(req.id) : null);
  } catch (err) {
    req?.log?.error({ err }, 'audit write failed');
  }
}
