import { after, before, beforeEach } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { env } from '../../src/config/env.js';

// Tests use a fixed secret, so they never depend on your .env file.
env.jwtSecret = 'test-secret';

const { createApp } = await import('../../src/app.js');
const { connectDb, disconnectDb } = await import('../../src/config/db.js');
await import('../../src/models/index.js');

/**
 * Call at the top of an API test file:
 * - starts an in-memory MongoDB before the tests and stops it after
 * - empties every collection before EACH test, so tests never affect each other
 * Returns the Express app for supertest.
 */
export function setupApi({ authLimit = 1000 } = {}) {
  const app = createApp({ clientOrigin: 'http://localhost:5173', authLimit });

  before(async () => {
    await connectDb('');
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
  });

  after(async () => {
    await disconnectDb();
  });

  return app;
}

let userCounter = 0;

/**
 * Registers a new user and returns helpers that send its token:
 *   const alex = await signUp(app);
 *   await alex.get('/api/transactions');
 */
export async function signUp(app, overrides = {}) {
  userCounter += 1;
  const body = {
    name: 'Test User',
    email: `user${userCounter}@test.dev`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`signUp failed: ${res.status} ${JSON.stringify(res.body)}`);

  const auth = (req) => req.set('Authorization', `Bearer ${res.body.token}`);
  return {
    user: res.body.user,
    token: res.body.token,
    password: body.password,
    get: (url) => auth(request(app).get(url)),
    post: (url, data) => auth(request(app).post(url)).send(data),
    put: (url, data) => auth(request(app).put(url)).send(data),
    patch: (url, data) => auth(request(app).patch(url)).send(data),
    delete: (url) => auth(request(app).delete(url)),
  };
}

// The id of one of the user's categories, by name ("Food", "Salary"...).
export async function categoryId(client, name) {
  const res = await client.get('/api/categories');
  const category = res.body.items.find((c) => c.name === name);
  if (!category) throw new Error(`No category called ${name}`);
  return category.id;
}

// A valid transaction body. Pass changes to override fields.
export function transactionBody(category, changes = {}) {
  return {
    type: 'expense',
    title: 'Lunch',
    amountCents: 1250,
    category,
    date: '2026-11-10',
    ...changes,
  };
}
