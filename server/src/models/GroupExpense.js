import mongoose from 'mongoose';
import { SPLIT_TYPES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

// How much of the expense one member must pay.
const shareSchema = new mongoose.Schema(
  {
    member: { type: mongoose.Schema.Types.ObjectId, required: true },
    amountCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

// A shared expense ("Dinner, 90.00, paid by Ana, split between 3"), or a settlement
// ("Luis paid Ana 30.00") when isSettlement is true.
const groupExpenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amountCents: { type: Number, required: true, min: 1 },
    paidBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    splitType: { type: String, enum: SPLIT_TYPES, default: 'equal' },
    // The shares always add up to amountCents.
    shares: { type: [shareSchema], required: true },
    date: { type: Date, required: true },
    isSettlement: { type: Boolean, default: false },
  },
  { timestamps: true },
);

groupExpenseSchema.index({ group: 1, date: -1 });

toJsonPlugin(groupExpenseSchema);

export const GroupExpense = mongoose.model('GroupExpense', groupExpenseSchema);
