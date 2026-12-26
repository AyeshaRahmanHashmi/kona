import pino from 'pino';
import fs from 'node:fs';
import { config } from './config.js';

// App logs go to stdout and to <LOG_DIR>/app.log (JSON lines).
// Business actions are additionally stored in the audit_logs table.
let stream = process.stdout;
if (!config.isTest) {
  fs.mkdirSync(config.logDir, { recursive: true });
  stream = pino.multistream([
    { stream: process.stdout },
    { stream: pino.destination({ dest: `${config.logDir}/app.log`, sync: false }) },
  ]);
}

export const logger = pino(
  {
    level: config.isTest ? 'silent' : config.logLevel,
    redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
  },
  stream,
);
