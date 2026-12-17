import mongoose from 'mongoose';
import { toJsonPlugin } from './plugins.js';

// A monthly spending limit for one expense category ("Food: 400 per month").
const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    limitCents: { type: Number, required: true, min: 1 },
    // Show a warning when spending reaches this percent of the limit.
    alertPercent: { type: Number, default: 80, min: 1, max: 100 },
  },
  { timestamps: true },
);

// One budget per category per user.
budgetSchema.index({ user: 1, category: 1 }, { unique: true });

toJsonPlugin(budgetSchema);

export const Budget = mongoose.model('Budget', budgetSchema);
