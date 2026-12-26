import { createApp } from './app.js';
import { config } from './config.js';
import { logger } from './logger.js';
import { getDb } from './db/index.js';

const app = createApp();
const server = app.listen(config.port, () => logger.info(`Nook API listening on http://localhost:${config.port}/api (${config.env})`));

function shutdown(signal) {
  logger.info({ signal }, 'shutting down');
  server.close(() => { getDb().close(); process.exit(0); });
  setTimeout(() => process.exit(1), 10_000).unref();
}
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));
process.on('unhandledRejection', (err) => logger.error({ err }, 'unhandledRejection'));
process.on('uncaughtException', (err) => { logger.fatal({ err }, 'uncaughtException'); process.exit(1); });
