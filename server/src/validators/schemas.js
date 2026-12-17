import {
  CATEGORY_COLORS,
  CURRENCIES,
  FREQUENCIES,
  SPLIT_TYPES,
  TRANSACTION_TYPES,
} from '../config/constants.js';
import { SORT_KEYS } from '../services/transactionService.js';
import { rules } from '../utils/validate.js';

// What each endpoint accepts. The routes use them with validateBody / validateQuery.

// ---------- auth ----------
export const registerSchema = {
  name: rules.string({ max: 60 }),
  email: rules.email(),
  password: rules.string({ min: 8, max: 100, multiline: true }),
};

export const loginSchema = {
  email: rules.email(),
  password: rules.string({ max: 100, multiline: true }),
};

export const profileSchema = {
  name: rules.string({ max: 60, required: false }),
  currency: rules.oneOf(CURRENCIES, { required: false }),
};

export const changePasswordSchema = {
  currentPassword: rules.string({ max: 100, multiline: true }),
  newPassword: rules.string({ min: 8, max: 100, multiline: true }),
};

// ---------- categories ----------
export const categorySchema = {
  name: rules.string({ max: 40 }),
  kind: rules.oneOf(TRANSACTION_TYPES),
  color: rules.oneOf(CATEGORY_COLORS, { required: false }),
  icon: rules.string({ max: 8, required: false }),
};

export const categoryUpdateSchema = {
  name: rules.string({ max: 40, required: false }),
  color: rules.oneOf(CATEGORY_COLORS, { required: false }),
  icon: rules.string({ max: 8, required: false }),
  archived: rules.boolean({ required: false }),
};

// ---------- transactions ----------
export const transactionSchema = {
  type: rules.oneOf(TRANSACTION_TYPES),
  title: rules.string({ max: 100 }),
  amountCents: rules.cents(),
  category: rules.objectId(),
  date: rules.day(),
  note: rules.string({ max: 500, required: false, multiline: true }),
  tags: rules.tags(),
};

// Query strings are always text, so numbers come as "1250".
const centsFromQuery = (value) => {
  if (value === undefined || value === '') return { value: undefined };
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? { value: number } : { error: 'must be a whole number of cents' };
};

export const transactionQuerySchema = {
  type: rules.oneOf(TRANSACTION_TYPES, { required: false }),
  category: rules.objectId({ required: false }),
  month: rules.month({ required: false }),
  from: rules.day({ required: false }),
  to: rules.day({ required: false }),
  q: rules.string({ max: 100, required: false }),
  tag: rules.string({ max: 30, required: false }),
  minCents: centsFromQuery,
  maxCents: centsFromQuery,
  sort: rules.oneOf(SORT_KEYS, { required: false }),
};

export const bulkDeleteSchema = {
  ids: (value) => {
    if (!Array.isArray(value) || value.length === 0) return { error: 'must be a non-empty list of ids' };
    if (value.length > 200) return { error: 'can have 200 ids at most' };
    const check = rules.objectId();
    for (const id of value) if (check(id).error) return { error: 'must contain only valid ids' };
    return { value };
  },
};

export const importSchema = {
  csv: rules.string({ max: 2_000_000, multiline: true }),
  dryRun: rules.boolean({ required: false }),
};

// ---------- budgets ----------
export const budgetSchema = {
  category: rules.objectId(),
  limitCents: rules.cents(),
  alertPercent: rules.integer({ min: 1, max: 100, required: false }),
};

export const budgetUpdateSchema = {
  limitCents: rules.cents({ required: false }),
  alertPercent: rules.integer({ min: 1, max: 100, required: false }),
};

export const monthQuerySchema = {
  month: rules.month({ required: false }),
};

// ---------- recurring ----------
export const recurringSchema = {
  title: rules.string({ max: 100 }),
  type: rules.oneOf(TRANSACTION_TYPES),
  amountCents: rules.cents(),
  category: rules.objectId(),
  frequency: rules.oneOf(FREQUENCIES),
  interval: rules.integer({ min: 1, max: 12, required: false }),
  startDate: rules.day(),
  endDate: rules.day({ required: false }),
};

export const recurringUpdateSchema = {
  title: rules.string({ max: 100, required: false }),
  type: rules.oneOf(TRANSACTION_TYPES, { required: false }),
  amountCents: rules.cents({ required: false }),
  category: rules.objectId({ required: false }),
  endDate: rules.day({ required: false }),
};

export const activeSchema = {
  active: rules.boolean(),
};

// ---------- goals ----------
export const goalSchema = {
  name: rules.string({ max: 60 }),
  targetCents: rules.cents(),
  deadline: rules.day({ required: false }),
  icon: rules.string({ max: 8, required: false }),
};

export const goalUpdateSchema = {
  name: rules.string({ max: 60, required: false }),
  targetCents: rules.cents({ required: false }),
  deadline: rules.day({ required: false }),
  icon: rules.string({ max: 8, required: false }),
  archived: rules.boolean({ required: false }),
};

export const contributionSchema = {
  amountCents: rules.cents(),
  kind: rules.oneOf(['deposit', 'withdraw']),
  date: rules.day({ required: false }),
  note: rules.string({ max: 200, required: false }),
};

// ---------- groups ----------
export const groupSchema = {
  name: rules.string({ max: 60 }),
  icon: rules.string({ max: 8, required: false }),
  currency: rules.oneOf(CURRENCIES, { required: false }),
  members: rules.arrayOf({ name: rules.string({ max: 40 }) }, { min: 1, max: 20 }),
};

export const groupUpdateSchema = {
  name: rules.string({ max: 60, required: false }),
  icon: rules.string({ max: 8, required: false }),
  currency: rules.oneOf(CURRENCIES, { required: false }),
};

export const memberSchema = {
  name: rules.string({ max: 40 }),
};

export const groupExpenseSchema = {
  title: rules.string({ max: 100 }),
  amountCents: rules.cents(),
  paidBy: rules.objectId(),
  splitType: rules.oneOf(SPLIT_TYPES),
  date: rules.day({ required: false }),
  // For "equal": who is in the split (empty = everybody).
  participants: (value) => {
    if (value === undefined) return { value: undefined };
    if (!Array.isArray(value)) return { error: 'must be a list of member ids' };
    return { value: value.map(String) };
  },
  // For "exact" and "percent".
  shares: rules.arrayOf(
    {
      member: rules.objectId(),
      amountCents: rules.integer({ min: 0, required: false }),
      percent: rules.number({ min: 0, max: 100, required: false }),
    },
    { required: false, max: 20 },
  ),
};

export const settleSchema = {
  from: rules.objectId(),
  to: rules.objectId(),
  amountCents: rules.cents(),
  date: rules.day({ required: false }),
};
