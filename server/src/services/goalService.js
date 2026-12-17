import { Goal } from '../models/Goal.js';
import { monthsBetween, startOfToday } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { percentOf } from '../utils/money.js';

/**
 * Adds the numbers the UI needs to a goal:
 * - savedCents: sum of contributions
 * - monthlyNeededCents: how much to save per month to reach the target by the deadline
 * - onTrack: compares what you saved with what you "should" have saved by now
 */
export function goalProgress(goal, now = new Date()) {
  const json = goal.toJSON();
  const savedCents = goal.contributions.reduce((sum, c) => sum + c.amountCents, 0);
  const remainingCents = Math.max(goal.targetCents - savedCents, 0);
  const completed = savedCents >= goal.targetCents;

  let monthlyNeededCents = null;
  let onTrack = null;
  let monthsLeft = null;

  if (goal.deadline && !completed) {
    const today = startOfToday(now);
    monthsLeft = monthsBetween(today, goal.deadline);
    monthlyNeededCents = monthsLeft > 0 ? Math.ceil(remainingCents / monthsLeft) : remainingCents;

    // Expected saved by now = target * (time passed / total time).
    const totalMs = goal.deadline - goal.createdAt;
    const passedMs = Math.min(Math.max(today - goal.createdAt, 0), totalMs);
    const expectedCents = totalMs > 0 ? Math.round((goal.targetCents * passedMs) / totalMs) : goal.targetCents;
    onTrack = savedCents >= expectedCents;
  }

  return {
    ...json,
    contributions: [...json.contributions].sort((a, b) => new Date(b.date) - new Date(a.date)),
    savedCents,
    remainingCents,
    percent: Math.min(percentOf(savedCents, goal.targetCents), 100),
    completed,
    monthsLeft,
    monthlyNeededCents,
    onTrack,
  };
}

async function getOwnGoal(userId, id) {
  const goal = await Goal.findOne({ _id: id, user: userId });
  if (!goal) throw HttpError.notFound('Goal');
  return goal;
}

export async function listGoals(userId, { includeArchived = false } = {}) {
  const filter = { user: userId };
  if (!includeArchived) filter.archived = false;
  const goals = await Goal.find(filter).sort({ createdAt: 1 });
  return goals.map((goal) => goalProgress(goal));
}

export async function getGoal(userId, id) {
  return goalProgress(await getOwnGoal(userId, id));
}

export async function createGoal(userId, values) {
  if (values.deadline && values.deadline <= startOfToday()) {
    throw HttpError.badRequest('deadline must be in the future');
  }
  const goal = await Goal.create({ ...values, user: userId });
  return goalProgress(goal);
}

export async function updateGoal(userId, id, changes) {
  const goal = await getOwnGoal(userId, id);
  goal.set(changes);
  await goal.save();
  return goalProgress(goal);
}

export async function deleteGoal(userId, id) {
  const result = await Goal.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) throw HttpError.notFound('Goal');
}

/**
 * Adds money (deposit) or takes it out (withdraw). You cannot take out more than you saved.
 */
export async function addContribution(userId, id, { amountCents, kind, date, note }) {
  const goal = await getOwnGoal(userId, id);
  const signed = kind === 'withdraw' ? -amountCents : amountCents;
  const saved = goal.contributions.reduce((sum, c) => sum + c.amountCents, 0);

  if (saved + signed < 0) {
    throw HttpError.badRequest('You cannot withdraw more than you have saved');
  }

  goal.contributions.push({ amountCents: signed, date: date ?? startOfToday(), note: note ?? '' });
  await goal.save();
  return goalProgress(goal);
}

export async function deleteContribution(userId, id, contributionId) {
  const goal = await getOwnGoal(userId, id);
  const contribution = goal.contributions.id(contributionId);
  if (!contribution) throw HttpError.notFound('Contribution');
  contribution.deleteOne();
  await goal.save();
  return goalProgress(goal);
}
