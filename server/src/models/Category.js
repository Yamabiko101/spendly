import mongoose from 'mongoose';
import { CATEGORY_COLORS, TRANSACTION_TYPES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

const categorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    // An expense category (Food) or an income category (Salary).
    kind: { type: String, enum: TRANSACTION_TYPES, required: true },
    color: { type: String, enum: CATEGORY_COLORS, default: 'gray' },
    icon: { type: String, default: '📦', maxlength: 8 },
    // Archived categories are hidden in forms but old transactions keep them.
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// One user cannot have two expense categories called "Food".
// The collation makes "food" and "Food" count as the same name.
categorySchema.index(
  { user: 1, kind: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);

toJsonPlugin(categorySchema);

export const Category = mongoose.model('Category', categorySchema);
