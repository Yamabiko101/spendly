import * as budgetService from '../services/budgetService.js';
import { currentMonth } from '../utils/dates.js';

export async function list(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  res.status(200).json(await budgetService.listBudgetsWithProgress(req.user._id, month));
}

export async function suggestions(req, res) {
  const month = req.validQuery.month ?? currentMonth();
  res.status(200).json({ items: await budgetService.suggestBudgets(req.user._id, month) });
}

export async function create(req, res) {
  res.status(201).json(await budgetService.createBudget(req.user._id, req.body));
}

export async function update(req, res) {
  res.status(200).json(await budgetService.updateBudget(req.user._id, req.params.id, req.body));
}

export async function remove(req, res) {
  await budgetService.deleteBudget(req.user._id, req.params.id);
  res.status(204).end();
}
