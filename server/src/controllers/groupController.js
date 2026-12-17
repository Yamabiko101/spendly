import * as groupService from '../services/groupService.js';

export async function list(req, res) {
  res.status(200).json({ items: await groupService.listGroups(req.user._id) });
}

export async function getOne(req, res) {
  res.status(200).json(await groupService.getGroupDetail(req.user._id, req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await groupService.createGroup(req.user._id, req.body));
}

export async function update(req, res) {
  res.status(200).json(await groupService.updateGroup(req.user._id, req.params.id, req.body));
}

export async function remove(req, res) {
  await groupService.deleteGroup(req.user._id, req.params.id);
  res.status(204).end();
}

export async function addMember(req, res) {
  res.status(201).json(await groupService.addMember(req.user._id, req.params.id, req.body.name));
}

export async function removeMember(req, res) {
  res.status(200).json(await groupService.removeMember(req.user._id, req.params.id, req.params.memberId));
}

export async function addExpense(req, res) {
  res.status(201).json(await groupService.addExpense(req.user._id, req.params.id, req.body));
}

export async function removeExpense(req, res) {
  res.status(200).json(await groupService.deleteExpense(req.user._id, req.params.id, req.params.expenseId));
}

export async function settle(req, res) {
  res.status(201).json(await groupService.settle(req.user._id, req.params.id, req.body));
}
