import * as recurringService from '../services/recurringService.js';

export async function list(req, res) {
  res.status(200).json(await recurringService.listRules(req.user._id));
}

export async function upcoming(req, res) {
  const days = Math.min(Math.max(Number.parseInt(req.query.days, 10) || 30, 1), 90);
  res.status(200).json({ items: await recurringService.upcomingPayments(req.user._id, days) });
}

export async function create(req, res) {
  res.status(201).json(await recurringService.createRule(req.user._id, req.body));
}

export async function update(req, res) {
  res.status(200).json(await recurringService.updateRule(req.user._id, req.params.id, req.body));
}

export async function setActive(req, res) {
  res.status(200).json(await recurringService.setActive(req.user._id, req.params.id, req.body.active));
}

export async function remove(req, res) {
  await recurringService.deleteRule(req.user._id, req.params.id);
  res.status(204).end();
}

// Runs this user's due rules now (the job does it every hour anyway).
export async function runNow(req, res) {
  res.status(200).json(await recurringService.runDueRules({ userId: req.user._id }));
}
