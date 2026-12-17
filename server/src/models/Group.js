import mongoose from 'mongoose';
import { CURRENCIES } from '../config/constants.js';
import { toJsonPlugin } from './plugins.js';

// A person in a group. They do not need an account: it is just a name.
const memberSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  // true for the member that represents the owner of the group ("You").
  isOwner: { type: Boolean, default: false },
});

memberSchema.set('toJSON', {
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
});

// A group to share costs ("Trip to Cusco"): who paid, who owes.
const groupSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    icon: { type: String, default: '👥', maxlength: 8 },
    currency: { type: String, enum: CURRENCIES, default: 'USD' },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true },
);

toJsonPlugin(groupSchema);

export const Group = mongoose.model('Group', groupSchema);
