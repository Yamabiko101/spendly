import { Group } from '../models/Group.js';
import { GroupExpense } from '../models/GroupExpense.js';
import { startOfToday } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import { computeBalances, simplifyDebts, splitByPercent, splitEqually } from '../utils/split.js';

async function getOwnGroup(userId, id) {
  const group = await Group.findOne({ _id: id, owner: userId });
  if (!group) throw HttpError.notFound('Group');
  return group;
}

function memberIds(group) {
  return group.members.map((member) => String(member._id));
}

/**
 * Balances + suggested payments + totals, everything the group page needs.
 */
async function summarize(group) {
  const expenses = await GroupExpense.find({ group: group._id }).sort({ date: -1, createdAt: -1 });
  const ids = memberIds(group);
  const balances = computeBalances(ids, expenses);
  const nameOf = new Map(group.members.map((m) => [String(m._id), m.name]));

  const realExpenses = expenses.filter((expense) => !expense.isSettlement);
  return {
    group: group.toJSON(),
    expenses: expenses.map((expense) => expense.toJSON()),
    balances: ids.map((id) => ({ member: id, name: nameOf.get(id), balanceCents: balances.get(id) })),
    settleUp: simplifyDebts(balances).map((payment) => ({
      ...payment,
      fromName: nameOf.get(payment.from),
      toName: nameOf.get(payment.to),
    })),
    totals: {
      spentCents: realExpenses.reduce((sum, e) => sum + e.amountCents, 0),
      expenseCount: realExpenses.length,
    },
  };
}

export async function listGroups(userId) {
  const groups = await Group.find({ owner: userId }).sort({ updatedAt: -1 });
  const totals = await GroupExpense.aggregate([
    { $match: { group: { $in: groups.map((g) => g._id) }, isSettlement: false } },
    { $group: { _id: '$group', spentCents: { $sum: '$amountCents' }, count: { $sum: 1 } } },
  ]);
  const byGroup = new Map(totals.map((row) => [String(row._id), row]));

  return groups.map((group) => ({
    ...group.toJSON(),
    spentCents: byGroup.get(String(group._id))?.spentCents ?? 0,
    expenseCount: byGroup.get(String(group._id))?.count ?? 0,
  }));
}

export async function getGroupDetail(userId, id) {
  return summarize(await getOwnGroup(userId, id));
}

// The owner is always the first member ("You").
export async function createGroup(userId, { name, icon, currency, members }) {
  const names = [...new Set(members.map((m) => m.name))];
  const group = await Group.create({
    owner: userId,
    name,
    icon,
    currency,
    members: [{ name: 'You', isOwner: true }, ...names.filter((n) => n !== 'You').map((n) => ({ name: n }))],
  });
  return summarize(group);
}

export async function updateGroup(userId, id, changes) {
  const group = await getOwnGroup(userId, id);
  group.set(changes);
  await group.save();
  return summarize(group);
}

export async function addMember(userId, id, name) {
  const group = await getOwnGroup(userId, id);
  if (group.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
    throw HttpError.conflict(`${name} is already in the group`);
  }
  group.members.push({ name });
  await group.save();
  return summarize(group);
}

// A member can only leave when their balance is 0 (nobody owes them, they owe nobody).
export async function removeMember(userId, id, memberId) {
  const group = await getOwnGroup(userId, id);
  const member = group.members.id(memberId);
  if (!member) throw HttpError.notFound('Member');
  if (member.isOwner) throw HttpError.badRequest('The owner cannot leave the group');

  const expenses = await GroupExpense.find({ group: group._id });
  const balance = computeBalances(memberIds(group), expenses).get(String(member._id));
  const involved = expenses.some(
    (e) => String(e.paidBy) === String(member._id) || e.shares.some((s) => String(s.member) === String(member._id)),
  );
  if (balance !== 0) {
    throw HttpError.conflict(`${member.name} still has a balance. Settle up first.`);
  }
  if (involved) {
    throw HttpError.conflict(`${member.name} is part of old expenses and cannot be removed`);
  }

  member.deleteOne();
  await group.save();
  return summarize(group);
}

export async function deleteGroup(userId, id) {
  const group = await getOwnGroup(userId, id);
  await GroupExpense.deleteMany({ group: group._id });
  await group.deleteOne();
}

/**
 * Builds the shares of an expense from the request:
 * - equal:   between `participants` (or everybody)
 * - exact:   shares[].amountCents must add up to the total
 * - percent: shares[].percent must add up to 100
 */
export function buildShares(group, { amountCents, splitType, participants, shares }) {
  const ids = new Set(memberIds(group));
  const checkMember = (member) => {
    if (!ids.has(String(member))) throw HttpError.badRequest('A member in the split is not in this group');
  };

  if (splitType === 'equal') {
    const list = participants && participants.length > 0 ? participants : [...ids];
    list.forEach(checkMember);
    return splitEqually(amountCents, [...new Set(list.map(String))]);
  }

  if (!shares || shares.length === 0) {
    throw HttpError.badRequest(`shares are required for a ${splitType} split`);
  }
  shares.forEach((share) => checkMember(share.member));

  if (splitType === 'exact') {
    const sum = shares.reduce((total, share) => total + (share.amountCents ?? 0), 0);
    if (sum !== amountCents) {
      throw HttpError.badRequest(`The shares add up to ${sum} but the expense is ${amountCents}`);
    }
    return shares.map((share) => ({ member: share.member, amountCents: share.amountCents }));
  }

  // percent
  const totalPercent = shares.reduce((total, share) => total + (share.percent ?? 0), 0);
  if (Math.abs(totalPercent - 100) > 0.001) {
    throw HttpError.badRequest(`The percents add up to ${totalPercent}, not 100`);
  }
  return splitByPercent(amountCents, shares);
}

export async function addExpense(userId, groupId, values) {
  const group = await getOwnGroup(userId, groupId);
  if (!group.members.id(values.paidBy)) throw HttpError.badRequest('paidBy is not a member of this group');

  await GroupExpense.create({
    group: group._id,
    title: values.title,
    amountCents: values.amountCents,
    paidBy: values.paidBy,
    splitType: values.splitType,
    shares: buildShares(group, values),
    date: values.date ?? startOfToday(),
  });
  group.updatedAt = new Date(); // the group moves to the top of the list
  await group.save();
  return summarize(group);
}

export async function deleteExpense(userId, groupId, expenseId) {
  const group = await getOwnGroup(userId, groupId);
  const result = await GroupExpense.deleteOne({ _id: expenseId, group: group._id });
  if (result.deletedCount === 0) throw HttpError.notFound('Expense');
  return summarize(group);
}

// "from paid to X": stored as an expense paid by "from" where all of the share is "to".
export async function settle(userId, groupId, { from, to, amountCents, date }) {
  const group = await getOwnGroup(userId, groupId);
  if (!group.members.id(from) || !group.members.id(to)) throw HttpError.badRequest('Unknown member');
  if (String(from) === String(to)) throw HttpError.badRequest('A member cannot pay themselves');

  const fromName = group.members.id(from).name;
  const toName = group.members.id(to).name;
  await GroupExpense.create({
    group: group._id,
    title: `${fromName} paid ${toName}`,
    amountCents,
    paidBy: from,
    splitType: 'exact',
    shares: [{ member: to, amountCents }],
    date: date ?? startOfToday(),
    isSettlement: true,
  });
  return summarize(group);
}
