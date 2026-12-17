import { User } from '../models/User.js';
import { verifyToken } from '../services/tokenService.js';
import { HttpError } from '../utils/HttpError.js';

/**
 * Protects a route: only logged-in users pass.
 * The client sends:  Authorization: Bearer <token>
 * If the token is valid we load the user and put it in req.user for the next steps.
 */
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw HttpError.unauthorized();
  }

  const payload = verifyToken(token); // throws 401 if expired or fake

  const user = await User.findById(payload.sub);
  // tokenVersion changes when the password changes: old tokens stop working.
  if (!user || user.tokenVersion !== payload.ver) {
    throw HttpError.unauthorized('Your session has expired, please log in again');
  }

  req.user = user;
  next();
}
