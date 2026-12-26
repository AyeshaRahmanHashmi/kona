import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import crypto from 'node:crypto';
import { config } from './config.js';
import { logger } from './logger.js';
import { getDb } from './db/index.js';
import { globalLimiter } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import api from './routes/index.js';

export function createApp() {
  getDb(); // open + migrate on startup
  const app = express();
  app.set('trust proxy', 1); // behind a reverse proxy (nginx, Render, Fly...). Set to 0 if exposed directly.
  app.disable('x-powered-by');
  app.use(pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = req.headers['x-request-id'] || crypto.randomUUID();
      res.setHeader('X-Request-Id', id);
      return id;
    },
    customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    autoLogging: { ignore: (req) => req.url === '/api/health' },
  }));
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin.split(','), credentials: true }));
  app.use(globalLimiter);
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
