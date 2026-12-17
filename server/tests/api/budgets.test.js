import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { budgetStatus, forecastCents } from '../../src/services/budgetService.js';
import { categoryId, setupApi, signUp, transactionBody } from '../helpers/setup.js';

const app = setupApi();

describe('budget math', () => {
  it('status: ok, warning (at the alert), over (above the limit)', () => {
    assert.equal(budgetStatus(7999, 10000, 80), 'ok');
    assert.equal(budgetStatus(8000, 10000, 80), 'warning');
    assert.equal(budgetStatus(10000, 10000, 80), 'warning');
    assert.equal(budgetStatus(10001, 10000, 80), 'over');
  });

  it('forecast multiplies only the variable part', () => {
    assert.equal(forecastCents({ spentCents: 1000 }, { daysElapsed: 10, daysInMonth: 30 }), 3000);
    assert.equal(forecastCents({ spentCents: 96000, fixedCents: 95000 }, { daysElapsed: 10, daysInMonth: 30 }), 98000);
    assert.equal(forecastCents({ spentCents: 500 }, { daysElapsed: 0, daysInMonth: 30 }), 0);
  });
});

describe('budgets API', () => {
  it('creates a budget and shows spending of the month', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const created = await alex.post('/api/budgets', { category: food, limitCents: 10000 });
    assert.equal(created.status, 201);

    await alex.post('/api/transactions', transactionBody(food, { amountCents: 8500, date: '2026-10-05' }));
    await alex.post('/api/transactions', transactionBody(food, { amountCents: 99999, date: '2026-09-05' }));

    const res = await alex.get('/api/budgets?month=2026-10');
    assert.equal(res.status, 200);
    const [budget] = res.body.items;
    assert.equal(budget.spentCents, 8500);
    assert.equal(budget.remainingCents, 1500);
    assert.equal(budget.percentUsed, 85);
    assert.equal(budget.status, 'warning');
    assert.equal(budget.category.name, 'Food');
    assert.deepEqual(res.body.totals, { limitCents: 10000, spentCents: 8500, percentUsed: 85 });
  });

  it('one budget per category (409) and only for expense categories (400)', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/budgets', { category: food, limitCents: 10000 });
    assert.equal((await alex.post('/api/budgets', { category: food, limitCents: 5000 })).status, 409);

    const salary = await categoryId(alex, 'Salary');
    assert.equal((await alex.post('/api/budgets', { category: salary, limitCents: 5000 })).status, 400);
  });

  it('updates and deletes, and another user cannot', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const { body } = await alex.post('/api/budgets', { category: await categoryId(alex, 'Fun'), limitCents: 10000 });

    assert.equal((await maria.patch(`/api/budgets/${body.id}`, { limitCents: 1 })).status, 404);
    const updated = await alex.patch(`/api/budgets/${body.id}`, { limitCents: 20000, alertPercent: 90 });
    assert.equal(updated.body.limitCents, 20000);
    assert.equal(updated.body.alertPercent, 90);

    assert.equal((await maria.delete(`/api/budgets/${body.id}`)).status, 404);
    assert.equal((await alex.delete(`/api/budgets/${body.id}`)).status, 204);
  });

  it('suggests budgets from the 3 months before', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    for (const date of ['2026-08-10', '2026-09-10', '2026-10-10']) {
      await alex.post('/api/transactions', transactionBody(food, { amountCents: 30000, date }));
    }
    const res = await alex.get('/api/budgets/suggestions?month=2026-11');
    assert.equal(res.body.items[0].category.name, 'Food');
    assert.equal(res.body.items[0].averageCents, 30000);
    assert.equal(res.body.items[0].suggestedCents, 30000);
  });
});
