import { ZodError } from 'zod';
import { HttpError } from '../utils/errors.js';
import { config } from '../config.js';

export const notFoundHandler = (req, _res, next) =>
  next(new HttpError(404, `No route for ${req.method} ${req.path}`, 'NOT_FOUND'));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some fields are invalid',
        details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      },
    });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Request body is not valid JSON' } });
  }
  if (err?.code === 'ERR_SQLITE_ERROR' && /constraint/i.test(err.message || '')) {
    const fk = /FOREIGN KEY/i.test(err.message);
    return res.status(409).json({
      error: {
        code: fk ? 'IN_USE' : 'DUPLICATE_OR_INVALID',
        message: fk ? 'This record is linked to other data' : 'A record with these values already exists or breaks a rule',
      },
    });
  }
  req.log?.error({ err }, 'unhandled error');
  res.status(500).json({ error: { code: 'INTERNAL', message: config.isProd ? 'Something went wrong' : err.message } });
}
