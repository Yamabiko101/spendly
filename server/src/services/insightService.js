import mongoose from 'mongoose';
import { ANOMALY_MIN_DIFF_CENTS, ANOMALY_RATIO } from '../config/constants.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { addMonths, lastMonths, monthProgress, monthRange, toMonth } from '../utils/dates.js';
import { percentOf } from '../utils/money.js';
import { listBudgetsWithProgress } from './budgetService.js';
import { listGoals } from './goalService.js';
import { upcomingPayments } from './recurringService.js';

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

/**
 * Income and expenses per month, for the last `count` months (oldest first).
 * Months without data appear with 0, so the chart has no holes.
 */
export async function monthlyTrend(userId, month, count = 6) {
  const months = lastMonths(month, count);
  const { start } = monthRange(months[0]);
  const { end } = monthRange(month);

  const rows = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
        totalCents: { $sum: '$amountCents' },
      },
    },
  ]);

  return months.map((m) => {
    const income = rows.find((r) => r._id.month === m && r._id.type === 'income')?.totalCents ?? 0;
    const expense = rows.find((r) => r._id.month === m && r._id.type === 'expense')?.totalCents ?? 0;
    return { month: m, incomeCents: income, expenseCents: expense, netCents: income - expense };
  });
}

/**
 * Expenses per category this month, compared with the average of the 3 months before.
 */
export async function categoryBreakdown(userId, month) {
  const { start, end } = monthRange(month);
  const { start: historyStart } = monthRange(addMonths(month, -3));

  const rows = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), type: 'expense', date: { $gte: historyStart, $lt: end } } },
    {
      $group: {
        _id: '$category',
        currentCents: { $sum: { $cond: [{ $gte: ['$date', start] }, '$amountCents', 0] } },
        historyCents: { $sum: { $cond: [{ $lt: ['$date', start] }, '$amountCents', 0] } },
        count: { $sum: { $cond: [{ $gte: ['$date', start] }, 1, 0] } },
      },
    },
  ]);

  const categories = await Category.find({ _id: { $in: rows.map((r) => r._id) } });
  const byId = new Map(categories.map((c) => [String(c._id), c]));
  const totalCents = rows.reduce((sum, r) => sum + r.currentCents, 0);

  return rows
    .filter((row) => byId.has(String(row._id)))
    .map((row) => {
      const category = byId.get(String(row._id));
      const averageCents = Math.round(row.historyCents / 3);
      return {
        category: { id: String(category._id), name: category.name, color: category.color, icon: category.icon },
        totalCents: row.currentCents,
        count: row.count,
        share: percentOf(row.currentCents, totalCents),
        averageCents,
        changePercent: averageCents > 0 ? percentOf(row.currentCents - averageCents, averageCents) : null,
      };
    })
    .filter((row) => row.totalCents > 0 || row.averageCents > 0)
    .sort((a, b) => b.totalCents - a.totalCents);
}

/**
 * Plain-English observations ("insights") the dashboard shows as cards.
 * Each has a type, a severity (info / good / warning) and a message.
 */
export function buildInsights({ month, overview, previous, breakdown, budgets, now = new Date() }) {
  const insights = [];
  const progress = monthProgress(month, now);
  const isCurrent = month === toMonth(now);

  // 1. Categories far above their usual level.
  for (const row of breakdown) {
    const diff = row.totalCents - row.averageCents;
    if (row.averageCents > 0 && row.totalCents > row.averageCents * ANOMALY_RATIO && diff >= ANOMALY_MIN_DIFF_CENTS) {
      insights.push({
        type: 'spike',
        severity: 'warning',
        category: row.category,
        amountCents: diff,
        // "+250%" is hard to read; "3.5× your usual" is not.
        message:
          row.totalCents >= row.averageCents * 2
            ? `${row.category.name} is ${(row.totalCents / row.averageCents).toFixed(1)}× your 3-month average.`
            : `${row.category.name} is ${Math.round(row.changePercent)}% above your 3-month average.`,
      });
    }
  }

  // 2. Budgets over the limit, or on the way to it.
  for (const budget of budgets.items) {
    if (budget.status === 'over') {
      insights.push({
        type: 'budget-over',
        severity: 'warning',
        category: { id: budget.category.id, name: budget.category.name, icon: budget.category.icon },
        amountCents: -budget.remainingCents,
        message: `You went over your ${budget.category.name} budget.`,
      });
    } else if (isCurrent && budget.forecastOver) {
      insights.push({
        type: 'budget-forecast',
        severity: 'info',
        category: { id: budget.category.id, name: budget.category.name, icon: budget.category.icon },
        amountCents: budget.forecastCents - budget.limitCents,
        message: `At this pace you will pass your ${budget.category.name} budget before the month ends.`,
      });
    }
  }

  // 3. Savings rate.
  if (overview.incomeCents > 0 && progress.daysElapsed > 0) {
    const rate = overview.savingsRate;
    if (rate >= 20) {
      insights.push({ type: 'savings', severity: 'good', message: `You are saving ${rate}% of your income. Great job!` });
    } else if (rate < 0) {
      insights.push({ type: 'savings', severity: 'warning', message: 'You are spending more than you earn this month.' });
    }
  }

  // 4. Compared with last month.
  if (previous.expenseCents > 0 && !isCurrent) {
    const change = percentOf(overview.expenseCents - previous.expenseCents, previous.expenseCents);
    if (change <= -10) {
      insights.push({ type: 'trend', severity: 'good', message: `You spent ${Math.abs(change)}% less than last month.` });
    } else if (change >= 10) {
      insights.push({ type: 'trend', severity: 'info', message: `You spent ${change}% more than last month.` });
    }
  }

  return insights;
}

function overviewFrom(trendRow) {
  return {
    incomeCents: trendRow.incomeCents,
    expenseCents: trendRow.expenseCents,
    netCents: trendRow.netCents,
    savingsRate: trendRow.incomeCents > 0 ? percentOf(trendRow.netCents, trendRow.incomeCents) : 0,
  };
}

/**
 * Everything the dashboard shows, in one request.
 */
export async function dashboard(userId, month, now = new Date()) {
  const [trend, breakdown, budgets, upcoming, goals, biggest] = await Promise.all([
    monthlyTrend(userId, month, 6),
    categoryBreakdown(userId, month),
    listBudgetsWithProgress(userId, month, now),
    upcomingPayments(userId, 14, now),
    listGoals(userId),
    biggestExpenses(userId, month, 5),
  ]);

  const overview = overviewFrom(trend[trend.length - 1]);
  const previous = overviewFrom(trend[trend.length - 2]);
  const progress = monthProgress(month, now);

  return {
    month,
    overview: {
      ...overview,
      previousExpenseCents: previous.expenseCents,
      previousIncomeCents: previous.incomeCents,
      dailyAverageCents: progress.daysElapsed > 0 ? Math.round(overview.expenseCents / progress.daysElapsed) : 0,
      progress,
    },
    trend,
    breakdown,
    budgets: { totals: budgets.totals, items: budgets.items.slice(0, 5) },
    upcoming,
    goals: goals.slice(0, 3),
    biggest,
    insights: buildInsights({ month, overview, previous, breakdown, budgets, now }),
  };
}

export async function biggestExpenses(userId, month, limit) {
  const { start, end } = monthRange(month);
  return Transaction.find({ user: userId, type: 'expense', date: { $gte: start, $lt: end } })
    .sort({ amountCents: -1 })
    .limit(limit)
    .populate('category', 'name color icon kind');
}

/**
 * Spending per day of the month (calendar heatmap).
 */
export async function dailySpending(userId, month) {
  const { start, end } = monthRange(month);
  const rows = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), type: 'expense', date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        totalCents: { $sum: '$amountCents' },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((row) => ({ day: row._id, totalCents: row.totalCents, count: row.count }));
}
