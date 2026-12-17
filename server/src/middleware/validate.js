import { HttpError } from '../utils/HttpError.js';
import { validateObject } from '../utils/validate.js';

/**
 * Checks req.body with a schema (see utils/validate.js) before the controller runs.
 * After this middleware, req.body has ONLY the fields of the schema, already cleaned.
 *
 *   router.post('/', validateBody(transactionSchema), controller.create)
 */
export function validateBody(schema, options = {}) {
  return (req, _res, next) => {
    const { values, errors } = validateObject(schema, req.body, options);
    if (errors.length > 0) {
      return next(HttpError.badRequest('Validation failed', errors));
    }
    req.body = values;
    next();
  };
}

/**
 * Same idea for the query string (?month=2026-11). The clean values go to req.validQuery
 * because in Express 5 req.query cannot be replaced.
 */
export function validateQuery(schema) {
  return (req, _res, next) => {
    const { values, errors } = validateObject(schema, req.query);
    if (errors.length > 0) {
      return next(HttpError.badRequest('Invalid query', errors));
    }
    req.validQuery = values;
    next();
  };
}
