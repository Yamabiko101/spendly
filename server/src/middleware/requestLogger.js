import { randomUUID } from 'node:crypto';
import { logger } from '../utils/logger.js';

/**
 * Gives every request an id and logs one line when the response is sent:
 *   10:42:01 INFO  POST /api/transactions 201 12ms (req 1b2c3d4e)
 * The id is also sent back in the "X-Request-Id" header, so a bug report from the
 * browser can be matched with the server log.
 */
export function requestLogger({ enabled = true } = {}) {
  return (req, res, next) => {
    req.id = randomUUID().slice(0, 8);
    res.setHeader('X-Request-Id', req.id);

    if (!enabled) return next();

    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
      const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(0)}ms (req ${req.id})`;
      if (res.statusCode >= 500) logger.error(line);
      else if (res.statusCode >= 400) logger.warn(line);
      else logger.info(line);
    });

    next();
  };
}
