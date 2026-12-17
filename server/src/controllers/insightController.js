import * as insightService from '../services/insightService.js';
import { currentMonth } from '../utils/dates.js';

export async function dashboard(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  res.status(200).json(await insightService.dashboard(req.user._id, month));
}

export async function trend(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  const months = Math.min(Math.max(Number.parseInt(req.query.months, 10) || 6, 1), 24);
  res.status(200).json({ items: await insightService.monthlyTrend(req.user._id, month, months) });
}

export async function categories(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  res.status(200).json({ month, items: await insightService.categoryBreakdown(req.user._id, month) });
}

export async function daily(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  res.status(200).json({ month, items: await insightService.dailySpending(req.user._id, month) });
}
