import mongoose from 'mongoose';
import { HttpError } from '../utils/HttpError.js';

/**
 * Stops requests like GET /api/transactions/abc early: "abc" can never be a MongoDB id,
 * and without this check Mongoose would throw a CastError (a 500).
 *   router.get('/:id', validateId('id'), ...)
 */
export function validateId(...paramNames) {
  return (req, _res, next) => {
    for (const name of paramNames) {
      if (!mongoose.isValidObjectId(req.params[name])) {
        return next(HttpError.badRequest(`Invalid ${name}`));
      }
    }
    next();
  };
}
