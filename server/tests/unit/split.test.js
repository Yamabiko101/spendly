import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeBalances, simplifyDebts, splitByPercent, splitEqually } from '../../src/utils/split.js';

const total = (shares) => shares.reduce((sum, s) => sum + s.amountCents, 0);

describe('splitEqually', () => {
  it('gives the extra cents to the first members and keeps the total exact', () => {
    const shares = splitEqually(1000, ['a', 'b', 'c']);
    assert.deepEqual(shares.map((s) => s.amountCents), [334, 333, 333]);
    assert.equal(total(shares), 1000);
  });

  it('works when it divides exactly and with one person', () => {
    assert.deepEqual(splitEqually(900, ['a', 'b', 'c']).map((s) => s.amountCents), [300, 300, 300]);
    assert.deepEqual(splitEqually(999, ['a']).map((s) => s.amountCents), [999]);
  });

  it('throws with 0 people', () => {
    assert.throws(() => splitEqually(100, []));
  });
});

describe('splitByPercent', () => {
  it('keeps the total exact with the largest remainder', () => {
    const shares = splitByPercent(1001, [
      { member: 'a', percent: 33.33 },
      { member: 'b', percent: 33.33 },
      { member: 'c', percent: 33.34 },
    ]);
    assert.equal(total(shares), 1001);
  });

  it('70/30', () => {
    assert.deepEqual(
      splitByPercent(5000, [{ member: 'a', percent: 70 }, { member: 'b', percent: 30 }]).map((s) => s.amountCents),
      [3500, 1500],
    );
  });
});

describe('computeBalances', () => {
  it('payer gets +amount, each share -amount, and the sum is 0', () => {
    const balances = computeBalances(['a', 'b', 'c'], [
      { paidBy: 'a', amountCents: 900, shares: splitEqually(900, ['a', 'b', 'c']) },
      { paidBy: 'b', amountCents: 300, shares: [{ member: 'c', amountCents: 300 }] },
    ]);
    assert.deepEqual(Object.fromEntries(balances), { a: 600, b: 0, c: -600 });
    assert.equal([...balances.values()].reduce((s, v) => s + v, 0), 0);
  });
});

describe('simplifyDebts', () => {
  it('pays the biggest creditor first and clears every balance', () => {
    const balances = new Map([['a', 5000], ['b', -2000], ['c', -3000]]);
    const payments = simplifyDebts(balances);
    assert.deepEqual(payments, [
      { from: 'c', to: 'a', amountCents: 3000 },
      { from: 'b', to: 'a', amountCents: 2000 },
    ]);
  });

  it('returns nothing when everyone is even', () => {
    assert.deepEqual(simplifyDebts(new Map([['a', 0], ['b', 0]])), []);
  });

  it('applying the payments makes every balance 0', () => {
    const balances = new Map([['a', 1700], ['b', 300], ['c', -1200], ['d', -800]]);
    const after = new Map(balances);
    for (const p of simplifyDebts(balances)) {
      after.set(p.from, after.get(p.from) + p.amountCents);
      after.set(p.to, after.get(p.to) - p.amountCents);
    }
    assert.ok([...after.values()].every((v) => v === 0));
  });
});
