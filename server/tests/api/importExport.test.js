import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { categoryId, setupApi, signUp, transactionBody } from '../helpers/setup.js';

const app = setupApi();

describe('CSV export', () => {
  it('downloads the filtered transactions as CSV', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/transactions', transactionBody(food, { title: 'Dinner, drinks', amountCents: 4550, tags: ['friends', 'weekend'] }));
    await alex.post('/api/transactions', transactionBody(food, { date: '2026-10-01' }));

    const res = await alex.get('/api/transactions/export.csv?month=2026-11');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/csv/);
    assert.match(res.headers['content-disposition'], /spendly-2026-11\.csv/);
    assert.deepEqual(res.text.split('\n'), [
      'date,type,title,amount,category,tags,note',
      '2026-11-10,expense,"Dinner, drinks",45.50,Food,friends;weekend,',
    ]);
  });
});

describe('CSV import', () => {
  const csv = [
    'date,type,title,amount,category,tags,note',
    '2026-11-01,expense,Coffee,3.50,Food,coffee,',
    '2026-11-02,income,Side job,120,Freelance,,paid cash',
    '2026-11-03,expense,Vet,80.00,Pets,,',
    '2026-02-30,expense,Bad date,10,Food,,',
    '2026-11-04,expense,Bad amount,-5,Food,,',
  ].join('\n');

  it('dry run checks the file without saving', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/transactions/import', { csv, dryRun: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.valid, 3);
    assert.equal(res.body.imported, 0);
    assert.equal((await alex.get('/api/transactions')).body.total, 0);
  });

  it('imports good rows, reports bad ones with line numbers, creates missing categories', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/transactions/import', { csv });
    assert.equal(res.status, 201);
    assert.equal(res.body.imported, 3);
    assert.equal(res.body.skipped, 2);
    assert.deepEqual(res.body.errors.map((e) => e.line), [5, 6]);
    assert.deepEqual(res.body.newCategories, ['Pets']);

    const list = await alex.get('/api/transactions?sort=date');
    assert.deepEqual(list.body.items.map((t) => t.source), ['import', 'import', 'import']);
    assert.equal(list.body.items[1].amountCents, 12000);
  });

  it('refuses a file without the required columns', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/transactions/import', { csv: 'name,price\nCoffee,3' });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /Missing columns/);
  });

  it('export -> import gives the same data back', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/transactions', transactionBody(food, { title: 'Quote "test"', note: 'line one\nline two' }));
    const exported = await alex.get('/api/transactions/export.csv');

    const maria = await signUp(app);
    const res = await maria.post('/api/transactions/import', { csv: exported.text });
    assert.equal(res.body.imported, 1);
    const [item] = (await maria.get('/api/transactions')).body.items;
    assert.equal(item.title, 'Quote "test"');
    assert.equal(item.note, 'line one\nline two');
  });
});
