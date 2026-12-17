import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { categoryId, setupApi, signUp, transactionBody } from '../helpers/setup.js';

const app = setupApi();

describe('POST /api/transactions', () => {
  it('creates a transaction with the category filled in', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const res = await alex.post('/api/transactions', transactionBody(food, { tags: ['Work'], note: 'with the team' }));

    assert.equal(res.status, 201);
    assert.equal(res.body.amountCents, 1250);
    assert.equal(res.body.date, '2026-11-10T00:00:00.000Z');
    assert.equal(res.body.category.name, 'Food');
    assert.deepEqual(res.body.tags, ['work']);
    assert.equal(res.body.source, 'manual');
  });

  it('validates every field', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/transactions', {
      type: 'gift',
      title: '',
      amountCents: 12.5,
      category: 'abc',
      date: '2026-02-30',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.details.length, 5);
  });

  it('refuses an income category for an expense', async () => {
    const alex = await signUp(app);
    const salary = await categoryId(alex, 'Salary');
    const res = await alex.post('/api/transactions', transactionBody(salary));
    assert.equal(res.status, 400);
    assert.match(res.body.error, /is for income, not expense/);
  });

  it('refuses another user\'s category', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const mariaFood = await categoryId(maria, 'Food');
    const res = await alex.post('/api/transactions', transactionBody(mariaFood));
    assert.equal(res.status, 404);
  });
});

describe('GET /api/transactions', () => {
  let alex;
  let food;
  let transport;

  beforeEach(async () => {
    alex = await signUp(app);
    food = await categoryId(alex, 'Food');
    transport = await categoryId(alex, 'Transport');
    const salary = await categoryId(alex, 'Salary');
    const bodies = [
      transactionBody(food, { title: 'Last day of October', amountCents: 100, date: '2026-10-31' }),
      transactionBody(food, { title: 'Coffee', amountCents: 450, date: '2026-11-01', tags: ['coffee'] }),
      transactionBody(transport, { title: 'Taxi', amountCents: 2300, date: '2026-11-15', note: 'airport' }),
      transactionBody(food, { title: 'Dinner', amountCents: 4000, date: '2026-11-30' }),
      transactionBody(salary, { type: 'income', title: 'Salary', amountCents: 300000, date: '2026-11-01' }),
      transactionBody(food, { title: 'December lunch', amountCents: 999, date: '2026-12-01' }),
    ];
    for (const body of bodies) await alex.post('/api/transactions', body);
  });

  it('returns newest first with page info and totals', async () => {
    const res = await alex.get('/api/transactions');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 6);
    assert.equal(res.body.items[0].title, 'December lunch');
    assert.deepEqual(res.body.totals, { incomeCents: 300000, expenseCents: 7849, netCents: 292151 });
  });

  it('filters by month including the first and last day', async () => {
    const res = await alex.get('/api/transactions?month=2026-11&type=expense');
    assert.deepEqual(res.body.items.map((t) => t.title), ['Dinner', 'Taxi', 'Coffee']);
    assert.equal(res.body.totals.expenseCents, 6750);
  });

  it('filters by a date range where "to" includes the whole day', async () => {
    const res = await alex.get('/api/transactions?from=2026-11-15&to=2026-11-30');
    assert.deepEqual(res.body.items.map((t) => t.title).sort(), ['Dinner', 'Taxi']);
  });

  it('filters by category, tag, amount and text (title or note)', async () => {
    assert.equal((await alex.get(`/api/transactions?category=${transport}`)).body.total, 1);
    assert.equal((await alex.get('/api/transactions?tag=coffee')).body.total, 1);
    assert.equal((await alex.get('/api/transactions?minCents=1000&maxCents=5000')).body.total, 2);
    assert.equal((await alex.get('/api/transactions?q=AIRPORT')).body.items[0].title, 'Taxi');
    assert.equal((await alex.get('/api/transactions?q=(')).status, 200);
  });

  it('sorts by amount', async () => {
    const res = await alex.get('/api/transactions?sort=-amount&type=expense');
    assert.deepEqual(res.body.items.map((t) => t.amountCents), [4000, 2300, 999, 450, 100]);
  });

  it('paginates', async () => {
    const page1 = await alex.get('/api/transactions?limit=4&page=1');
    const page2 = await alex.get('/api/transactions?limit=4&page=2');
    assert.equal(page1.body.items.length, 4);
    assert.equal(page2.body.items.length, 2);
    assert.equal(page1.body.totalPages, 2);
    const ids = new Set([...page1.body.items, ...page2.body.items].map((t) => t.id));
    assert.equal(ids.size, 6);
  });

  it('returns 400 for bad filters', async () => {
    assert.equal((await alex.get('/api/transactions?month=2026-13')).status, 400);
    assert.equal((await alex.get('/api/transactions?sort=random')).status, 400);
  });

  it('never shows another user\'s transactions', async () => {
    const maria = await signUp(app);
    const res = await maria.get('/api/transactions');
    assert.equal(res.body.total, 0);
    assert.deepEqual(res.body.totals, { incomeCents: 0, expenseCents: 0, netCents: 0 });
  });

  it('lists tags and title suggestions', async () => {
    const tags = await alex.get('/api/transactions/tags');
    assert.deepEqual(tags.body.items, [{ tag: 'coffee', count: 1 }]);

    const suggestions = await alex.get('/api/transactions/suggestions?q=co');
    assert.equal(suggestions.body.items[0].title, 'Coffee');
    assert.equal(suggestions.body.items[0].amountCents, 450);
  });
});

describe('update and delete', () => {
  it('PUT replaces the fields and returns the new values', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const fun = await categoryId(alex, 'Fun');
    const created = await alex.post('/api/transactions', transactionBody(food, { note: 'old note', tags: ['a'] }));

    const res = await alex.put(`/api/transactions/${created.body.id}`, transactionBody(fun, { title: 'Cinema', amountCents: 1800 }));
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Cinema');
    assert.equal(res.body.category.name, 'Fun');
    assert.equal(res.body.note, '');
    assert.deepEqual(res.body.tags, []);
  });

  it('another user gets 404 on GET, PUT and DELETE', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const { body } = await alex.post('/api/transactions', transactionBody(food));
    const mariaFood = await categoryId(maria, 'Food');

    assert.equal((await maria.get(`/api/transactions/${body.id}`)).status, 404);
    assert.equal((await maria.put(`/api/transactions/${body.id}`, transactionBody(mariaFood))).status, 404);
    assert.equal((await maria.delete(`/api/transactions/${body.id}`)).status, 404);
    assert.equal((await alex.get(`/api/transactions/${body.id}`)).status, 200);
  });

  it('DELETE returns 204, then 404', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    const { body } = await alex.post('/api/transactions', transactionBody(food));
    assert.equal((await alex.delete(`/api/transactions/${body.id}`)).status, 204);
    assert.equal((await alex.delete(`/api/transactions/${body.id}`)).status, 404);
  });

  it('bulk delete only deletes the user\'s own transactions', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const a = await alex.post('/api/transactions', transactionBody(await categoryId(alex, 'Food')));
    const m = await maria.post('/api/transactions', transactionBody(await categoryId(maria, 'Food')));

    const res = await alex.post('/api/transactions/bulk-delete', { ids: [a.body.id, m.body.id] });
    assert.equal(res.status, 200);
    assert.equal(res.body.deleted, 1);
    assert.equal((await maria.get('/api/transactions')).body.total, 1);
  });

  it('bad ids return 400', async () => {
    const alex = await signUp(app);
    assert.equal((await alex.get('/api/transactions/abc')).status, 400);
    assert.equal((await alex.post('/api/transactions/bulk-delete', { ids: ['abc'] })).status, 400);
  });
});

describe('GET /api/transactions/suggestions', () => {
  it('suggests past titles that start with the text, most used first', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/transactions', transactionBody(food, { title: 'Coffee', amountCents: 450 }));
    await alex.post('/api/transactions', transactionBody(food, { title: 'Coffee', amountCents: 450 }));
    await alex.post('/api/transactions', transactionBody(food, { title: 'Cola', amountCents: 200 }));
    await alex.post('/api/transactions', transactionBody(food, { title: 'Lunch' }));

    const res = await alex.get('/api/transactions/suggestions?q=co');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.items.map((s) => s.title), ['Coffee', 'Cola']);
    assert.equal(res.body.items[0].uses, 2);
    assert.equal(res.body.items[0].category, food);
  });

  it('returns nothing for less than 2 characters', async () => {
    const alex = await signUp(app);
    const res = await alex.get('/api/transactions/suggestions?q=c');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.items, []);
  });
});
