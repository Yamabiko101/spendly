import mongoose from 'mongoose';
import { CURRENCIES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // unique creates an index; two users can never share an email.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // We never store the password itself, only a bcrypt hash of it.
    passwordHash: { type: String, required: true },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    // Bumped when the password changes, so old login tokens stop working.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

toJsonPlugin(userSchema, { hidden: ['passwordHash', 'tokenVersion'] });

export const User = mongoose.model('User', userSchema);
