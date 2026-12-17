import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Goal } from '../../src/models/Goal.js';
import { goalProgress } from '../../src/services/goalService.js';
import { setupApi, signUp } from '../helpers/setup.js';

const app = setupApi();

describe('goalProgress', () => {
  it('computes saved, percent, monthly needed and on-track', () => {
    const goal = new Goal({
      user: '64b7f0c2a1b2c3d4e5f60718',
      name: 'Laptop',
      targetCents: 120000,
      deadline: new Date('2027-05-01'),
      contributions: [
        { amountCents: 30000, date: new Date('2026-09-01') },
        { amountCents: -5000, date: new Date('2026-10-01') },
      ],
    });
    goal.createdAt = new Date('2026-05-01');

    const result = goalProgress(goal, new Date('2026-11-01'));
    assert.equal(result.savedCents, 25000);
    assert.equal(result.remainingCents, 95000);
    assert.equal(result.monthsLeft, 6);
    assert.equal(result.monthlyNeededCents, 15834); // rounded UP so you reach the target
    assert.equal(result.onTrack, false); // half the time passed, much less than half saved
  });

  it('a completed goal needs nothing more', () => {
    const goal = new Goal({ user: '64b7f0c2a1b2c3d4e5f60718', name: 'x', targetCents: 100, contributions: [{ amountCents: 150, date: new Date() }] });
    const result = goalProgress(goal);
    assert.equal(result.completed, true);
    assert.equal(result.percent, 100);
    assert.equal(result.remainingCents, 0);
  });
});

describe('goals API', () => {
  it('creates a goal, deposits, withdraws and deletes a contribution', async () => {
    const alex = await signUp(app);
    const created = await alex.post('/api/goals', { name: 'Bike', targetCents: 50000, deadline: '2030-01-01' });
    assert.equal(created.status, 201);
    const id = created.body.id;

    await alex.post(`/api/goals/${id}/contributions`, { amountCents: 20000, kind: 'deposit' });
    const afterWithdraw = await alex.post(`/api/goals/${id}/contributions`, { amountCents: 5000, kind: 'withdraw' });
    assert.equal(afterWithdraw.status, 201);
    assert.equal(afterWithdraw.body.savedCents, 15000);
    assert.equal(afterWithdraw.body.percent, 30);

    const contributionId = afterWithdraw.body.contributions.find((c) => c.amountCents === -5000).id;
    const res = await alex.delete(`/api/goals/${id}/contributions/${contributionId}`);
    assert.equal(res.body.savedCents, 20000);
  });

  it('cannot withdraw more than saved', async () => {
    const alex = await signUp(app);
    const { body } = await alex.post('/api/goals', { name: 'Bike', targetCents: 50000 });
    const res = await alex.post(`/api/goals/${body.id}/contributions`, { amountCents: 1, kind: 'withdraw' });
    assert.equal(res.status, 400);
  });

  it('refuses a deadline in the past', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/goals', { name: 'Old', targetCents: 100, deadline: '2020-01-01' });
    assert.equal(res.status, 400);
  });

  it('archived goals are hidden by default; other users get 404', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const { body } = await alex.post('/api/goals', { name: 'Car', targetCents: 100000 });

    assert.equal((await maria.get(`/api/goals/${body.id}`)).status, 404);
    assert.equal((await maria.post(`/api/goals/${body.id}/contributions`, { amountCents: 1, kind: 'deposit' })).status, 404);

    await alex.patch(`/api/goals/${body.id}`, { archived: true });
    assert.equal((await alex.get('/api/goals')).body.items.length, 0);
    assert.equal((await alex.get('/api/goals?includeArchived=true')).body.items.length, 1);
  });
});
