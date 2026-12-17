import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setupApi, signUp } from '../helpers/setup.js';

const app = setupApi();

async function createTrip(client) {
  const res = await client.post('/api/groups', { name: 'Trip', members: [{ name: 'Ana' }, { name: 'Luis' }] });
  const [you, ana, luis] = res.body.group.members.map((m) => m.id);
  return { id: res.body.group.id, you, ana, luis, res };
}

const balanceOf = (body, member) => body.balances.find((b) => b.member === member).balanceCents;

describe('groups', () => {
  it('creates a group with "You" as the first member', async () => {
    const alex = await signUp(app);
    const { res } = await createTrip(alex);
    assert.equal(res.status, 201);
    assert.deepEqual(res.body.group.members.map((m) => m.name), ['You', 'Ana', 'Luis']);
    assert.equal(res.body.group.members[0].isOwner, true);
  });

  it('equal split: balances add up to 0 and settle-up clears them', async () => {
    const alex = await signUp(app);
    const { id, you, ana, luis } = await createTrip(alex);

    const res = await alex.post(`/api/groups/${id}/expenses`, { title: 'Dinner', amountCents: 9000, paidBy: you, splitType: 'equal' });
    assert.equal(res.status, 201);
    assert.equal(balanceOf(res.body, you), 6000);
    assert.equal(balanceOf(res.body, ana), -3000);
    assert.equal(balanceOf(res.body, luis), -3000);
    assert.equal(res.body.totals.spentCents, 9000);
    assert.equal(res.body.settleUp.length, 2);

    let body = res.body;
    for (const payment of res.body.settleUp) {
      body = (await alex.post(`/api/groups/${id}/settle`, { from: payment.from, to: payment.to, amountCents: payment.amountCents })).body;
    }
    assert.ok(body.balances.every((b) => b.balanceCents === 0));
    assert.deepEqual(body.settleUp, []);
    assert.equal(body.totals.spentCents, 9000); // settlements are not spending
  });

  it('equal split between some participants only', async () => {
    const alex = await signUp(app);
    const { id, you, ana, luis } = await createTrip(alex);
    const res = await alex.post(`/api/groups/${id}/expenses`, {
      title: 'Taxi', amountCents: 1001, paidBy: ana, splitType: 'equal', participants: [ana, luis],
    });
    assert.equal(balanceOf(res.body, you), 0);
    assert.equal(balanceOf(res.body, ana) + balanceOf(res.body, luis), 0);
  });

  it('exact split must add up to the total', async () => {
    const alex = await signUp(app);
    const { id, you, ana } = await createTrip(alex);
    const bad = await alex.post(`/api/groups/${id}/expenses`, {
      title: 'Hotel', amountCents: 10000, paidBy: you, splitType: 'exact',
      shares: [{ member: you, amountCents: 6000 }, { member: ana, amountCents: 3000 }],
    });
    assert.equal(bad.status, 400);
    assert.match(bad.body.error, /add up to 9000/);
  });

  it('percent split must add up to 100', async () => {
    const alex = await signUp(app);
    const { id, you, ana } = await createTrip(alex);
    const ok = await alex.post(`/api/groups/${id}/expenses`, {
      title: 'Tour', amountCents: 10000, paidBy: ana, splitType: 'percent',
      shares: [{ member: you, percent: 70 }, { member: ana, percent: 30 }],
    });
    assert.equal(ok.status, 201);
    assert.equal(balanceOf(ok.body, you), -7000);

    const bad = await alex.post(`/api/groups/${id}/expenses`, {
      title: 'Tour', amountCents: 10000, paidBy: ana, splitType: 'percent',
      shares: [{ member: you, percent: 70 }, { member: ana, percent: 20 }],
    });
    assert.equal(bad.status, 400);
  });

  it('refuses members from another group', async () => {
    const alex = await signUp(app);
    const trip = await createTrip(alex);
    const other = await createTrip(alex);
    const res = await alex.post(`/api/groups/${trip.id}/expenses`, { title: 'X', amountCents: 100, paidBy: other.ana, splitType: 'equal' });
    assert.equal(res.status, 400);
  });

  it('members: add, refuse duplicates, cannot remove someone with expenses', async () => {
    const alex = await signUp(app);
    const { id, you, ana } = await createTrip(alex);
    const added = await alex.post(`/api/groups/${id}/members`, { name: 'Sofía' });
    assert.equal(added.status, 201);
    assert.equal((await alex.post(`/api/groups/${id}/members`, { name: 'sofía' })).status, 409);

    const sofia = added.body.group.members.find((m) => m.name === 'Sofía').id;
    assert.equal((await alex.delete(`/api/groups/${id}/members/${sofia}`)).status, 200);

    await alex.post(`/api/groups/${id}/expenses`, { title: 'X', amountCents: 100, paidBy: ana, splitType: 'equal' });
    assert.equal((await alex.delete(`/api/groups/${id}/members/${ana}`)).status, 409);
    assert.equal((await alex.delete(`/api/groups/${id}/members/${you}`)).status, 400);
  });

  it('list shows totals; another user sees nothing and gets 404', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const { id, you } = await createTrip(alex);
    await alex.post(`/api/groups/${id}/expenses`, { title: 'X', amountCents: 300, paidBy: you, splitType: 'equal' });

    const list = await alex.get('/api/groups');
    assert.equal(list.body.items[0].spentCents, 300);
    assert.equal((await maria.get('/api/groups')).body.items.length, 0);
    assert.equal((await maria.get(`/api/groups/${id}`)).status, 404);
    assert.equal((await maria.delete(`/api/groups/${id}`)).status, 404);
  });

  it('deleting an expense updates the balances', async () => {
    const alex = await signUp(app);
    const { id, you } = await createTrip(alex);
    const res = await alex.post(`/api/groups/${id}/expenses`, { title: 'X', amountCents: 300, paidBy: you, splitType: 'equal' });
    const expenseId = res.body.expenses[0].id;
    const after = await alex.delete(`/api/groups/${id}/expenses/${expenseId}`);
    assert.ok(after.body.balances.every((b) => b.balanceCents === 0));
  });
});
