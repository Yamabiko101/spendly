import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildInsights } from '../../src/services/insightService.js';
import { categoryId, setupApi, signUp, transactionBody } from '../helpers/setup.js';

const app = setupApi();

describe('insights API', () => {
  it('trend returns every month (with zeros) oldest first', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const salary = await categoryId(alex, 'Salary');
    await alex.post('/api/transactions', transactionBody(food, { amountCents: 1000, date: '2026-09-15' }));
    await alex.post('/api/transactions', transactionBody(salary, { type: 'income', amountCents: 5000, date: '2026-11-01' }));

    const res = await alex.get('/api/insights/trend?month=2026-11&months=3');
    assert.deepEqual(res.body.items, [
      { month: '2026-09', incomeCents: 0, expenseCents: 1000, netCents: -1000 },
      { month: '2026-10', incomeCents: 0, expenseCents: 0, netCents: 0 },
      { month: '2026-11', incomeCents: 5000, expenseCents: 0, netCents: 5000 },
    ]);
  });

  it('category breakdown compares with the 3-month average', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    for (const date of ['2026-08-10', '2026-09-10', '2026-10-10']) {
      await alex.post('/api/transactions', transactionBody(food, { amountCents: 10000, date }));
    }
    await alex.post('/api/transactions', transactionBody(food, { amountCents: 15000, date: '2026-11-10' }));

    const res = await alex.get('/api/insights/categories?month=2026-11');
    const [row] = res.body.items;
    assert.equal(row.category.name, 'Food');
    assert.equal(row.totalCents, 15000);
    assert.equal(row.averageCents, 10000);
    assert.equal(row.changePercent, 50);
    assert.equal(row.share, 100);
  });

  it('dashboard returns everything for the month', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/transactions', transactionBody(food, { amountCents: 4000, date: '2026-10-03' }));
    await alex.post('/api/transactions', transactionBody(food, { amountCents: 2000, date: '2026-10-03' }));

    const res = await alex.get('/api/insights/dashboard?month=2026-10');
    assert.equal(res.status, 200);
    assert.equal(res.body.overview.expenseCents, 6000);
    assert.equal(res.body.overview.dailyAverageCents, Math.round(6000 / 31));
    assert.equal(res.body.trend.length, 6);
    assert.equal(res.body.biggest[0].amountCents, 4000);
    for (const key of ['breakdown', 'budgets', 'upcoming', 'goals', 'insights']) {
      assert.ok(key in res.body, key);
    }

    const daily = await alex.get('/api/insights/daily?month=2026-10');
    assert.deepEqual(daily.body.items, [{ day: '2026-10-03', totalCents: 6000, count: 2 }]);
  });

  it('only counts the user\'s own data', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    await maria.post('/api/transactions', transactionBody(await categoryId(maria, 'Food'), { amountCents: 777 }));
    const res = await alex.get('/api/insights/dashboard?month=2026-11');
    assert.equal(res.body.overview.expenseCents, 0);
  });

  it('rejects a bad month', async () => {
    const alex = await signUp(app);
    assert.equal((await alex.get('/api/insights/dashboard?month=nov')).status, 400);
  });
});

describe('buildInsights', () => {
  const base = {
    month: '2026-10',
    overview: { incomeCents: 0, expenseCents: 0, savingsRate: 0 },
    previous: { expenseCents: 0 },
    breakdown: [],
    budgets: { items: [] },
    now: new Date('2026-11-15'),
  };

  it('finds a spending spike only when it is big enough', () => {
    const row = (total, average) => ({
      category: { id: '1', name: 'Food' }, totalCents: total, averageCents: average, changePercent: ((total - average) / average) * 100,
    });
    assert.equal(buildInsights({ ...base, breakdown: [row(20000, 10000)] })[0].type, 'spike');
    assert.equal(buildInsights({ ...base, breakdown: [row(1500, 1000)] }).length, 0); // only $5 more
  });

  it('praises a good savings rate and warns about spending more than income', () => {
    const good = buildInsights({ ...base, overview: { incomeCents: 1000, expenseCents: 500, savingsRate: 50 } });
    assert.equal(good[0].severity, 'good');
    const bad = buildInsights({ ...base, overview: { incomeCents: 1000, expenseCents: 1500, savingsRate: -50 } });
    assert.equal(bad[0].severity, 'warning');
  });
});
