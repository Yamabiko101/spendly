import mongoose from 'mongoose';
import { toJsonPlugin } from './plugins.js';

// Money put into (or taken out of) a goal. Negative amount = withdrawal.
const contributionSchema = new mongoose.Schema(
  {
    amountCents: { type: Number, required: true },
    date: { type: Date, required: true },
    note: { type: String, default: '', maxlength: 200 },
  },
  { timestamps: true },
);

toJsonPlugin(contributionSchema);

// A savings goal: "Laptop, 1,200 by June".
const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    targetCents: { type: Number, required: true, min: 1 },
    deadline: { type: Date, default: null },
    icon: { type: String, default: '🎯', maxlength: 8 },
    contributions: { type: [contributionSchema], default: [] },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

toJsonPlugin(goalSchema);

export const Goal = mongoose.model('Goal', goalSchema);
