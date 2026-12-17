import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

/**
 * A JWT is a signed "pass" the client keeps and sends with every request.
 * It contains the user id (sub) and tokenVersion (ver). Anyone can READ it,
 * but only the server can CREATE a valid one, because only it knows JWT_SECRET.
 */
export function signToken(user) {
  return jwt.sign({ sub: String(user._id), ver: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw HttpError.unauthorized('Your session has expired, please log in again');
    }
    throw HttpError.unauthorized('Invalid token');
  }
}
