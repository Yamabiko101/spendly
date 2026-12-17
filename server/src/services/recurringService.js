import { RecurringRule } from '../models/RecurringRule.js';
import { Transaction } from '../models/Transaction.js';
import { startOfToday, toDay } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { logger } from '../utils/logger.js';
import { dueDates, nextOccurrence, upcomingDates } from '../utils/recurrence.js';
import { getCategoryForType } from './categoryService.js';

const CATEGORY_FIELDS = 'name color icon kind';

// Average cost per month of a rule, for the "subscriptions cost you X per month" number.
export function monthlyEquivalentCents(rule) {
  const perYear = { weekly: 52 / rule.interval, monthly: 12 / rule.interval, yearly: 1 / rule.interval };
  return Math.round((rule.amountCents * perYear[rule.frequency]) / 12);
}

function withExtras(rule) {
  return {
    ...rule.toJSON(),
    monthlyCents: monthlyEquivalentCents(rule),
    upcoming: rule.active ? upcomingDates(rule, 3).map(toDay) : [],
  };
}

export async function listRules(userId) {
  const rules = await RecurringRule.find({ user: userId })
    .sort({ active: -1, nextRunDate: 1 })
    .populate('category', CATEGORY_FIELDS);

  const items = rules.map(withExtras);
  const active = items.filter((rule) => rule.active);
  return {
    items,
    totals: {
      monthlyExpenseCents: active.filter((r) => r.type === 'expense').reduce((s, r) => s + r.monthlyCents, 0),
      monthlyIncomeCents: active.filter((r) => r.type === 'income').reduce((s, r) => s + r.monthlyCents, 0),
    },
  };
}

async function getOwnRule(userId, id) {
  const rule = await RecurringRule.findOne({ _id: id, user: userId });
  if (!rule) throw HttpError.notFound('Recurring rule');
  return rule;
}

export async function createRule(userId, values) {
  await getCategoryForType(userId, values.category, values.type);
  if (values.endDate && values.endDate < values.startDate) {
    throw HttpError.badRequest('endDate must be after startDate');
  }
  const rule = await RecurringRule.create({
    ...values,
    user: userId,
    nextRunDate: values.startDate,
  });
  // A rule that started in the past creates its missing payments right away.
  await runRule(rule);
  await rule.populate('category', CATEGORY_FIELDS);
  return withExtras(rule);
}

export async function updateRule(userId, id, changes) {
  const rule = await getOwnRule(userId, id);
  const type = changes.type ?? rule.type;
  const category = changes.category ?? rule.category;
  if (changes.type || changes.category) {
    await getCategoryForType(userId, category, type);
  }
  rule.set(changes);
  if (rule.endDate && rule.endDate < rule.startDate) {
    throw HttpError.badRequest('endDate must be after startDate');
  }
  await rule.save();
  await rule.populate('category', CATEGORY_FIELDS);
  return withExtras(rule);
}

/**
 * Pause or resume. When resuming we do NOT create the payments of the paused time:
 * the next payment is the first date from today.
 */
export async function setActive(userId, id, active) {
  const rule = await getOwnRule(userId, id);
  if (active && !rule.active) {
    const today = startOfToday();
    let next = rule.nextRunDate;
    while (next < today) {
      next = nextOccurrence(next, rule.frequency, rule.interval, rule.startDate.getUTCDate());
    }
    rule.nextRunDate = next;
  }
  rule.active = active;
  await rule.save();
  await rule.populate('category', CATEGORY_FIELDS);
  return withExtras(rule);
}

// Deleting a rule keeps the transactions it already created.
export async function deleteRule(userId, id) {
  const result = await RecurringRule.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) throw HttpError.notFound('Recurring rule');
}

/**
 * Creates the transactions of one rule that are due until `now`.
 * The unique index (recurringRule + date) makes this safe to run twice.
 */
export async function runRule(rule, now = new Date()) {
  if (!rule.active) return 0;
  const { dates, nextRunDate } = dueDates(rule, startOfToday(now));
  if (dates.length === 0) return 0;

  const docs = dates.map((date) => ({
    user: rule.user,
    type: rule.type,
    title: rule.title,
    amountCents: rule.amountCents,
    category: rule.category,
    date,
    source: 'recurring',
    recurringRule: rule._id,
  }));

  let created = docs.length;
  try {
    // ordered: false = keep inserting the others if one is a duplicate.
    await Transaction.insertMany(docs, { ordered: false });
  } catch (err) {
    if (err.code !== 11000) throw err;
    created = err.insertedDocs?.length ?? 0;
  }

  rule.nextRunDate = nextRunDate;
  rule.lastRunAt = now;
  if (rule.endDate && nextRunDate > rule.endDate) rule.active = false;
  await rule.save();
  return created;
}

/**
 * Runs every due rule (of everyone, or of one user). Used by the job and by
 * POST /api/recurring/run. Returns how many transactions were created.
 */
export async function runDueRules({ userId, now = new Date() } = {}) {
  const filter = { active: true, nextRunDate: { $lte: startOfToday(now) } };
  if (userId) filter.user = userId;

  const rules = await RecurringRule.find(filter);
  let created = 0;
  for (const rule of rules) {
    created += await runRule(rule, now);
  }
  if (created > 0) logger.info(`Recurring: created ${created} transactions from ${rules.length} rules`);
  return { rules: rules.length, created };
}

// Payments expected in the next `days` days (for the dashboard).
export async function upcomingPayments(userId, days = 14, now = new Date()) {
  const today = startOfToday(now);
  const until = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  const rules = await RecurringRule.find({ user: userId, active: true, nextRunDate: { $lte: until } })
    .populate('category', CATEGORY_FIELDS);

  const payments = [];
  for (const rule of rules) {
    for (const date of upcomingDates(rule, 5)) {
      if (date > until) break;
      payments.push({
        rule: String(rule._id),
        title: rule.title,
        type: rule.type,
        amountCents: rule.amountCents,
        category: rule.category,
        date: toDay(date),
      });
    }
  }
  return payments.sort((a, b) => a.date.localeCompare(b.date));
}
