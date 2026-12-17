import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { categoryId, setupApi, signUp, transactionBody } from '../helpers/setup.js';

const app = setupApi();

describe('categories', () => {
  it('creates a category and refuses a duplicate name (any case)', async () => {
    const alex = await signUp(app);
    const created = await alex.post('/api/categories', { name: 'Pets', kind: 'expense', color: 'orange', icon: '🐶' });
    assert.equal(created.status, 201);
    assert.equal(created.body.name, 'Pets');

    const duplicate = await alex.post('/api/categories', { name: 'pets', kind: 'expense' });
    assert.equal(duplicate.status, 409);
  });

  it('the same name is allowed for expense and income', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/categories', { name: 'Food', kind: 'income' });
    assert.equal(res.status, 201);
  });

  it('renames and archives; archived ones are hidden unless asked', async () => {
    const alex = await signUp(app);
    const id = await categoryId(alex, 'Fun');
    const res = await alex.patch(`/api/categories/${id}`, { name: 'Hobbies', archived: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.name, 'Hobbies');

    const visible = await alex.get('/api/categories');
    assert.ok(!visible.body.items.some((c) => c.id === id));
    const all = await alex.get('/api/categories?includeArchived=true');
    assert.ok(all.body.items.some((c) => c.id === id));
  });

  it('cannot delete a category that has transactions (409), can delete an unused one', async () => {
    const alex = await signUp(app);
    const food = await categoryId(alex, 'Food');
    await alex.post('/api/transactions', transactionBody(food));
    const used = await alex.delete(`/api/categories/${food}`);
    assert.equal(used.status, 409);

    const other = await categoryId(alex, 'Other');
    const unused = await alex.delete(`/api/categories/${other}`);
    assert.equal(unused.status, 204);
  });

  it('a user cannot change or delete another user\'s category (404)', async () => {
    const alex = await signUp(app);
    const maria = await signUp(app);
    const alexFood = await categoryId(alex, 'Food');

    assert.equal((await maria.patch(`/api/categories/${alexFood}`, { name: 'Hacked' })).status, 404);
    assert.equal((await maria.delete(`/api/categories/${alexFood}`)).status, 404);
  });
});
