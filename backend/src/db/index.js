import { DatabaseSync } from 'node:sqlite'; // built into Node 22.13+, nothing to compile
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { schema } from './schema.js';

let db;

/**
 * Single shared connection. Use DB_FILE=':memory:' for tests.
 * Small wrapper so the rest of the code can use db.prepare / db.transaction / db.pragma.
 * To move to Postgres later, this file and the .prepare() calls are what change.
 */
export function getDb() {
  if (db) return db;
  if (config.dbFile !== ':memory:') fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
  const raw = new DatabaseSync(config.dbFile);
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  raw.exec(schema);
  db = {
    prepare: (sql) => raw.prepare(sql),
    exec: (sql) => raw.exec(sql),
    pragma: (s) => raw.exec(`PRAGMA ${s}`),
    close: () => raw.close(),
    transaction: (fn) => (...args) => {
      raw.exec('BEGIN IMMEDIATE');
      try {
        const result = fn(...args);
        raw.exec('COMMIT');
        return result;
      } catch (err) {
        try { raw.exec('ROLLBACK'); } catch { /* already rolled back */ }
        throw err;
      }
    },
  };
  return db;
}
