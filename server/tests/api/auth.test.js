import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import { setupApi, signUp } from '../helpers/setup.js';

const app = setupApi({ authLimit: 1000 });

describe('POST /api/auth/register', () => {
  it('creates the user, returns a token, never returns the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alex', email: 'Alex@Example.com ', password: 'password123' });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, 'alex@example.com');
    assert.equal(res.body.user.currency, 'USD');
    assert.equal(typeof res.body.token, 'string');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.equal(res.body.user.tokenVersion, undefined);
  });

  it('gives every new user the default categories', async () => {
    const alex = await signUp(app);
    const res = await alex.get('/api/categories');
    assert.equal(res.status, 200);
    assert.ok(res.body.items.some((c) => c.name === 'Food' && c.kind === 'expense'));
    assert.ok(res.body.items.some((c) => c.name === 'Salary' && c.kind === 'income'));
  });

  it('returns 409 for an email that is already used (any case)', async () => {
    await signUp(app, { email: 'same@test.dev' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'SAME@test.dev', password: 'password123' });
    assert.equal(res.status, 409);
  });

  it('validates name, email and password', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '123' });
    assert.equal(res.status, 400);
    assert.equal(res.body.details.length, 3);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password', async () => {
    await signUp(app, { email: 'login@test.dev', password: 'secret-pass' });
    const res = await request(app).post('/api/auth/login').send({ email: 'login@test.dev', password: 'secret-pass' });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
  });

  it('gives the same 401 message for a wrong password and an unknown email', async () => {
    await signUp(app, { email: 'login2@test.dev' });
    const wrong = await request(app).post('/api/auth/login').send({ email: 'login2@test.dev', password: 'nope-nope' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@test.dev', password: 'nope-nope' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error, unknown.body.error);
  });
});

describe('protected routes', () => {
  it('return 401 without a token or with a fake one', async () => {
    const none = await request(app).get('/api/transactions');
    const fake = await request(app).get('/api/transactions').set('Authorization', 'Bearer abc.def.ghi');
    assert.equal(none.status, 401);
    assert.equal(fake.status, 401);
  });

  it('GET /api/auth/me returns the logged-in user', async () => {
    const alex = await signUp(app, { name: 'Alex' });
    const res = await alex.get('/api/auth/me');
    assert.equal(res.status, 200);
    assert.equal(res.body.user.name, 'Alex');
  });
});

describe('profile and password', () => {
  it('PATCH /api/auth/me changes name and currency only', async () => {
    const alex = await signUp(app);
    const res = await alex.patch('/api/auth/me', { name: 'New Name', currency: 'EUR', email: 'hack@test.dev' });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.name, 'New Name');
    assert.equal(res.body.user.currency, 'EUR');
    assert.notEqual(res.body.user.email, 'hack@test.dev');
  });

  it('changing the password makes the old token stop working', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/auth/change-password', { currentPassword: alex.password, newPassword: 'brand-new-pass' });
    assert.equal(res.status, 200);

    const old = await alex.get('/api/auth/me');
    assert.equal(old.status, 401);

    const fresh = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`);
    assert.equal(fresh.status, 200);
  });

  it('rejects a wrong current password', async () => {
    const alex = await signUp(app);
    const res = await alex.post('/api/auth/change-password', { currentPassword: 'wrong-one', newPassword: 'brand-new-pass' });
    assert.equal(res.status, 400);
  });
});

describe('rate limit', () => {
  it('blocks login after too many tries', async () => {
    const { createApp } = await import('../../src/app.js');
    const limited = createApp({ authLimit: 3 });
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await request(limited).post('/api/auth/login').send({ email: 'x@test.dev', password: 'whatever1' });
      statuses.push(res.status);
    }
    assert.deepEqual(statuses, [401, 401, 401, 429]);
  });
});

describe('errors and misc', () => {
  it('unknown routes return a JSON 404 with a request id', async () => {
    const res = await request(app).get('/api/nothing-here');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Route not found: GET /api/nothing-here');
    assert.equal(res.body.requestId, res.headers['x-request-id']);
  });

  it('bad JSON returns 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'Request body is not valid JSON');
  });

  it('GET /api/health works without login', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });
});
