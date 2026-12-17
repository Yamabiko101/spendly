// Math for splitting a shared bill between people, in whole cents.
// The hard part: 10.00 / 3 = 3.333... We cannot pay a third of a cent,
// so some people pay one cent more. The total must ALWAYS stay exact.

/**
 * splitEqually(1000, ['a', 'b', 'c']) ->
 *   [{ member: 'a', amountCents: 334 }, { member: 'b', amountCents: 333 }, { member: 'c', amountCents: 333 }]
 * The extra cents go to the first members.
 */
export function splitEqually(totalCents, memberIds) {
  if (memberIds.length === 0) throw new Error('Cannot split between 0 people');
  const base = Math.floor(totalCents / memberIds.length);
  const remainder = totalCents - base * memberIds.length;

  return memberIds.map((member, index) => ({
    member,
    amountCents: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * splitByPercent(1000, [{ member: 'a', percent: 50 }, { member: 'b', percent: 50 }])
 * Percents must add up to 100. Leftover cents go to the shares with the biggest
 * decimal part ("largest remainder"), so the result is as fair as possible.
 */
export function splitByPercent(totalCents, parts) {
  const exact = parts.map((part) => (totalCents * part.percent) / 100);
  const shares = parts.map((part, index) => ({
    member: part.member,
    amountCents: Math.floor(exact[index]),
  }));

  let leftover = totalCents - shares.reduce((sum, share) => sum + share.amountCents, 0);
  const byDecimal = exact
    .map((value, index) => ({ index, decimal: value - Math.floor(value) }))
    .sort((a, b) => b.decimal - a.decimal);

  for (const { index } of byDecimal) {
    if (leftover === 0) break;
    shares[index].amountCents += 1;
    leftover -= 1;
  }

  return shares;
}

/**
 * Net balance of each member: positive = others owe them, negative = they owe.
 * For each expense: the payer gets +amount, each person in the split gets -share.
 * A settlement ("Ana paid Luis 20") is stored the same way: Ana paid, Luis's share is 20.
 */
export function computeBalances(memberIds, expenses) {
  const balances = new Map(memberIds.map((id) => [String(id), 0]));

  for (const expense of expenses) {
    const payer = String(expense.paidBy);
    balances.set(payer, (balances.get(payer) ?? 0) + expense.amountCents);
    for (const share of expense.shares) {
      const member = String(share.member);
      balances.set(member, (balances.get(member) ?? 0) - share.amountCents);
    }
  }

  return balances;
}

/**
 * The fewest payments (usually) to make every balance 0.
 * Greedy: the person who owes the most pays the person who is owed the most, repeat.
 * Returns [{ from, to, amountCents }].
 */
export function simplifyDebts(balances) {
  const creditors = [];
  const debtors = [];
  for (const [member, amount] of balances) {
    if (amount > 0) creditors.push({ member, amount });
    if (amount < 0) debtors.push({ member, amount: -amount });
  }
  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const payments = [];
  let c = 0;
  let d = 0;
  while (c < creditors.length && d < debtors.length) {
    const amountCents = Math.min(creditors[c].amount, debtors[d].amount);
    payments.push({ from: debtors[d].member, to: creditors[c].member, amountCents });
    creditors[c].amount -= amountCents;
    debtors[d].amount -= amountCents;
    if (creditors[c].amount === 0) c += 1;
    if (debtors[d].amount === 0) d += 1;
  }

  return payments;
}
