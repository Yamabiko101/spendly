import mongoose from 'mongoose';
import { TRANSACTION_SOURCES, TRANSACTION_TYPES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

// One money movement: an expense (money out) or an income (money in).
const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    // Always positive. The "type" says if it is money in or out.
    amountCents: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'amountCents must be a whole number' },
    },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    // Midnight UTC of the day.
    date: { type: Date, required: true },
    note: { type: String, default: '', maxlength: 500 },
    tags: { type: [String], default: [] },
    // Where it came from: typed by the user, created by a recurring rule, a CSV import...
    source: { type: String, enum: TRANSACTION_SOURCES, default: 'manual' },
    recurringRule: { type: mongoose.Schema.Types.ObjectId, ref: 'RecurringRule', default: null },
  },
  { timestamps: true },
);

// Most queries are "this user's transactions, newest first".
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1, date: -1 });
// The recurring job must never create the same payment twice for one day.
transactionSchema.index(
  { recurringRule: 1, date: 1 },
  { unique: true, partialFilterExpression: { recurringRule: { $type: 'objectId' } } },
);

toJsonPlugin(transactionSchema);

export const Transaction = mongoose.model('Transaction', transactionSchema);
