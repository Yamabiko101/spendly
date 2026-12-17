import * as goalService from '../services/goalService.js';

export async function list(req, res) {
  const includeArchived = req.query.includeArchived === 'true';
  res.status(200).json({ items: await goalService.listGoals(req.user._id, { includeArchived }) });
}

export async function getOne(req, res) {
  res.status(200).json(await goalService.getGoal(req.user._id, req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await goalService.createGoal(req.user._id, req.body));
}

export async function update(req, res) {
  res.status(200).json(await goalService.updateGoal(req.user._id, req.params.id, req.body));
}

export async function remove(req, res) {
  await goalService.deleteGoal(req.user._id, req.params.id);
  res.status(204).end();
}

export async function addContribution(req, res) {
  res.status(201).json(await goalService.addContribution(req.user._id, req.params.id, req.body));
}

export async function removeContribution(req, res) {
  res
    .status(200)
    .json(await goalService.deleteContribution(req.user._id, req.params.id, req.params.contributionId));
}
