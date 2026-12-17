import mongoose from 'mongoose';
import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { monthProgress, monthRange } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { percentOf } from '../utils/money.js';
import { getCategoryForType } from './categoryService.js';

/**
 * "ok" under the alert, "warning" between alert and limit, "over" above the limit.
 */
export function budgetStatus(spentCents, limitCents, alertPercent) {
  if (spentCents > limitCents) return 'over';
  if (spentCents >= (limitCents * alertPercent) / 100) return 'warning';
  return 'ok';
}

/**
 * Forecast: if you keep spending at the same speed, how much will you spend this month?
 * Fixed payments (rent, created by recurring rules) happen once, so we do not multiply them.
 * forecast = fixed + variable / days elapsed * days in month
 */
export function forecastCents({ spentCents, fixedCents = 0 }, { daysElapsed, daysInMonth }) {
  if (daysElapsed === 0) return 0;
  const variable = spentCents - fixedCents;
  return fixedCents + Math.round((variable / daysElapsed) * daysInMonth);
}

// Spending per category in a month: Map(categoryId -> { spentCents, fixedCents })
export async function spendingByCategory(userId, month) {
  const { start, end } = monthRange(month);
  const rows = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        type: 'expense',
        date: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: '$category',
        spentCents: { $sum: '$amountCents' },
        fixedCents: { $sum: { $cond: [{ $eq: ['$source', 'recurring'] }, '$amountCents', 0] } },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), { spentCents: row.spentCents, fixedCents: row.fixedCents }]));
}

/**
 * Every budget with its numbers for one month.
 */
export async function listBudgetsWithProgress(userId, month, now = new Date()) {
  const [budgets, spending] = await Promise.all([
    Budget.find({ user: userId }).populate('category', 'name color icon kind archived'),
    spendingByCategory(userId, month),
  ]);
  const progress = monthProgress(month, now);

  const items = budgets
    .filter((budget) => budget.category) // category was deleted
    .map((budget) => {
      const spent = spending.get(String(budget.category._id)) ?? { spentCents: 0, fixedCents: 0 };
      const { spentCents } = spent;
      const forecast = forecastCents(spent, progress);
      return {
        ...budget.toJSON(),
        month,
        spentCents,
        remainingCents: budget.limitCents - spentCents,
        percentUsed: percentOf(spentCents, budget.limitCents),
        status: budgetStatus(spentCents, budget.limitCents, budget.alertPercent),
        forecastCents: forecast,
        forecastOver: progress.daysElapsed < progress.daysInMonth && forecast > budget.limitCents,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);

  const totalLimitCents = items.reduce((sum, item) => sum + item.limitCents, 0);
  const totalSpentCents = items.reduce((sum, item) => sum + item.spentCents, 0);

  return {
    month,
    items,
    totals: {
      limitCents: totalLimitCents,
      spentCents: totalSpentCents,
      percentUsed: percentOf(totalSpentCents, totalLimitCents),
    },
    progress,
  };
}

export async function createBudget(userId, values) {
  await getCategoryForType(userId, values.category, 'expense');
  const exists = await Budget.exists({ user: userId, category: values.category });
  if (exists) throw HttpError.conflict('This category already has a budget');
  const budget = await Budget.create({ ...values, user: userId });
  return budget.populate('category', 'name color icon kind archived');
}

export async function updateBudget(userId, id, changes) {
  const budget = await Budget.findOneAndUpdate({ _id: id, user: userId }, changes, {
    returnDocument: 'after',
    runValidators: true,
  }).populate('category', 'name color icon kind archived');
  if (!budget) throw HttpError.notFound('Budget');
  return budget;
}

export async function deleteBudget(userId, id) {
  const result = await Budget.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) throw HttpError.notFound('Budget');
}

/**
 * Suggests a budget for each expense category: the average of the last 3 full months,
 * rounded up to the next 10. Helps new users start ("smart budgets").
 */
export async function suggestBudgets(userId, month) {
  const { start } = monthRange(month);
  const from = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 3, 1));

  const rows = await Transaction.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(String(userId)),
        type: 'expense',
        date: { $gte: from, $lt: start },
      },
    },
    { $group: { _id: '$category', totalCents: { $sum: '$amountCents' } } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
    { $unwind: '$category' },
  ]);

  return rows
    .map((row) => {
      const average = row.totalCents / 3;
      return {
        category: { id: String(row.category._id), name: row.category.name, icon: row.category.icon, color: row.category.color },
        averageCents: Math.round(average),
        suggestedCents: Math.ceil(average / 1000) * 1000,
      };
    })
    .sort((a, b) => b.averageCents - a.averageCents);
}
