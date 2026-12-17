import mongoose from 'mongoose';
import { FREQUENCIES, TRANSACTION_TYPES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

// "Netflix, 15.49, every month on day 3": the server creates the transaction when it is due.
const recurringRuleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: TRANSACTION_TYPES, required: true },
    amountCents: { type: Number, required: true, min: 1 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    frequency: { type: String, enum: FREQUENCIES, required: true },
    // Every `interval` weeks/months/years (2 + weekly = every two weeks).
    interval: { type: Number, default: 1, min: 1, max: 12 },
    // The first payment. Its day of the month is the "anchor" for monthly rules.
    startDate: { type: Date, required: true },
    // The next payment that has NOT been created yet.
    nextRunDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    active: { type: Boolean, default: true },
    lastRunAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// The job looks for "active rules that are due".
recurringRuleSchema.index({ active: 1, nextRunDate: 1 });

toJsonPlugin(recurringRuleSchema);

export const RecurringRule = mongoose.model('RecurringRule', recurringRuleSchema);
