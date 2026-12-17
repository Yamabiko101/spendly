import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';

/**
 * The last middleware. Every error ends here and becomes one JSON shape:
 *   { "error": "message", "details": ["..."], "requestId": "1b2c3d4e" }
 * Express knows this is an error handler because it has 4 parameters.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const send = (status, error, details = []) =>
    res.status(status).json({ error, details, requestId: req.id });

  // Errors we created on purpose (validation, not found, 401...).
  if (err instanceof HttpError) {
    return send(err.status, err.message, err.details);
  }

  // The body is not valid JSON (thrown by express.json()).
  if (err.type === 'entity.parse.failed') {
    return send(400, 'Request body is not valid JSON');
  }
  if (err.type === 'entity.too.large') {
    return send(413, 'Request body is too large');
  }

  // Mongoose validation (a second safety net after our own validation).
  if (err.name === 'ValidationError') {
    return send(400, 'Validation failed', Object.values(err.errors).map((e) => e.message));
  }

  // A value that cannot become the right type (for example a bad ObjectId in a query).
  if (err.name === 'CastError') {
    return send(400, `Invalid value for ${err.path}`);
  }

  // Unique index violated (E11000), for example the same email twice.
  if (err.code === 11000) {
    return send(409, 'This already exists');
  }

  // Anything else is a bug or an outage: log the full error, but do not leak details.
  logger.error(`Unhandled error (req ${req.id}) ${req.method} ${req.originalUrl}`, err);
  return send(500, 'Something went wrong on the server');
}
