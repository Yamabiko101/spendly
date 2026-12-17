import { HttpError } from '../utils/HttpError.js';

/**
 * Allows at most `max` requests per `windowMs` from the same IP address.
 * We use it on login/register so nobody can try thousands of passwords.
 * The counters live in memory: fine for one server, a real cluster would use Redis.
 */
export function rateLimit({ windowMs, max, message = 'Too many requests, try again later' }) {
  const hits = new Map(); // ip -> { count, resetAt }

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    res.setHeader('RateLimit-Remaining', Math.max(max - entry.count, 0));

    if (entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return next(new HttpError(429, message));
    }

    next();
  };
}
