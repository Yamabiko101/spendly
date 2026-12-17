import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RecurringRule } from '../../src/models/RecurringRule.js';
import { runDueRules } from '../../src/services/recurringService.js';
import { addMonths, currentMonth, toDay } from '../../src/utils/dates.js';
import { categoryId, setupApi, signUp } from '../helpers/setup.js';

const app = setupApi();

// The first day of a month some months ago, as "YYYY-MM-DD".
const monthsAgo = (count, day = '01') => `${addMonths(currentMonth(), -count)}-${day}`;

async function createNetflix(client, changes = {}) {
  return client.post('/api/recurring', {
    title: 'Netflix',
    type: 'expense',
    amountCents: 1549,
    category: await categoryId(client, 'Subscriptions'),
    frequency: 'monthly',
    startDate: monthsAgo(2),
    ...changes,
  });
}

describe('recurring rules', () => {
  it('a rule that started in the past creates the missing transactions right away', async () => {
    const alex = await signUp(app);
    const res = await createNetflix(alex);
    assert.equal(res.status, 201);
    assert.equal(res.body.monthlyCents, 1549);
    assert.equal(res.body.upcoming.length, 3);

    const list = await alex.get('/api/transactions?sort=date');
    assert.equal(list.body.total, 3); // 2 months ago, last month, this month
    assert.ok(list.body.items.every((t) => t.source === 'recurring'));
    assert.equal(list.body.items[0].date.slice(0, 10), monthsAgo(2));
  });

  it('running twice never creates duplicates', async () => {
    const alex = await signUp(app);
    await createNetflix(alex);
    await runDueRules();
    const again = await alex.post('/api/recurring/run');
    assert.equal(again.body.created, 0);
    assert.equal((await alex.get('/api/transactions')).body.total, 3);
  });

  it('a rule in the future creates nothing yet and shows as upcoming', async () => {
    const alex = await signUp(app);
    const soon = new Date(Date.now() + 3 * 86400000);
    await createNetflix(alex, { startDate: toDay(soon) });
    assert.equal((await alex.get('/api/transactions')).body.total, 0);

    const upcoming = await alex.get('/api/recurring/upcoming?days=7');
    assert.equal(upcoming.body.items.length, 1);
    assert.equal(upcoming.body.items[0].date, toDay(soon));
  });

  it('pausing stops new payments; resuming skips the paused time', async () => {
    const alex = await signUp(app);
    const { body } = await createNetflix(alex, { frequency: 'weekly', startDate: toDay(new Date()) });

    const paused = await alex.patch(`/api/recurring/${body.id}/active`, { active: false });
    assert.equal(paused.body.active, false);
    assert.deepEqual(paused.body.upcoming, []);

    // Pretend the rule was paused for a long time.
    await RecurringRule.updateOne({ _id: body.id }, { nextRunDate: new Date(monthsAgo(3)) });
    const resumed = await alex.patch(`/api/recurring/${body.id}/active`, { active: true });
    assert.ok(new Date(resumed.body.nextRunDate) >= new Date(toDay(new Date())));
  });

  it('stops at endDate', async () => {
    const alex = await signUp(app);
    await createNetflix(alex, { startDate: monthsAgo(3, '10'), endDate: monthsAgo(2, '15') });
    assert.equal((await alex.get('/api/transactions')).body.total, 2);
    const rules = await alex.get('/api/recurring');
    assert.equal(rules.body.items[0].active, false);
  });

  it('validates the rule', async () => {
    const alex = await signUp(app);
    const bad = await createNetflix(alex, { frequency: 'daily', interval: 0 });
    assert.equal(bad.status, 400);
    const backwards = await createNetflix(alex, { startDate: '2026-05-01', endDate: '2026-04-01' });
    assert.equal(backwards.status, 400);
  });

  it('totals per month count weekly rules as 52/12 payments', async () => {
    const alex = await signUp(app);
    await createNetflix(alex, { frequency: 'weekly', amountCents: 1200, startDate: toDay(new Date(Date.now() + 86400000)) });
    const res = await alex.get('/api/recurring');
    assert.equal(res.body.totals.monthlyExpenseCents, 5200);
  });

  it('another user cannot see, change or delete the rule', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const { body } = await createNetflix(alex);
    assert.equal((await maria.get('/api/recurring')).body.items.length, 0);
    assert.equal((await maria.patch(`/api/recurring/${body.id}`, { amountCents: 1 })).status, 404);
    assert.equal((await maria.delete(`/api/recurring/${body.id}`)).status, 404);
  });

  it('deleting a rule keeps its transactions', async () => {
    const alex = await signUp(app);
    const { body } = await createNetflix(alex);
    assert.equal((await alex.delete(`/api/recurring/${body.id}`)).status, 204);
    assert.equal((await alex.get('/api/transactions')).body.total, 3);
  });
});
