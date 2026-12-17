import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { createDefaultCategories } from './categoryService.js';
import { signToken } from './tokenService.js';

// How slow bcrypt is on purpose. Higher = harder to guess passwords, but slower logins.
const BCRYPT_ROUNDS = 10;

export async function register({ name, email, password }) {
  const exists = await User.exists({ email });
  if (exists) {
    throw HttpError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });
  await createDefaultCategories(user._id);

  return { user, token: signToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email });
  // Same message for "no user" and "wrong password": we do not tell attackers which emails exist.
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!valid) {
    throw HttpError.unauthorized('Email or password is incorrect');
  }
  return { user, token: signToken(user) };
}

export async function updateProfile(user, changes) {
  Object.assign(user, changes);
  await user.save();
  return user;
}

export async function changePassword(user, { currentPassword, newPassword }) {
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw HttpError.badRequest('Current password is incorrect');
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Every token signed with the old version stops working (log out other devices).
  user.tokenVersion += 1;
  await user.save();
  return { user, token: signToken(user) };
}
