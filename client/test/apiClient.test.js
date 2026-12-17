import { describe, expect, it, vi } from 'vitest';
import { ApiError, api, setToken, setUnauthorizedHandler, toQueryString } from '../src/api/client.js';
import { mockFetch } from './helpers.jsx';

describe('toQueryString', () => {
  it('skips empty values', () => {
    expect(toQueryString({ month: '2026-11', q: '', type: undefined, page: 2 })).toBe('?month=2026-11&page=2');
    expect(toQueryString({})).toBe('');
  });
});

describe('request', () => {
  it('sends the token and JSON body', async () => {
    setToken('abc');
    const fetch = mockFetch({ 'POST /transactions': { status: 201, body: { id: '1' } } });

    const result = await api.post('/transactions', { title: 'Lunch' });

    expect(result).toEqual({ id: '1' });
    const [, options] = fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(options.body)).toEqual({ title: 'Lunch' });
  });

  it('throws an ApiError with the server message, details and request id', async () => {
    mockFetch({
      'POST /transactions': { status: 400, body: { error: 'Validation failed', details: ['title is required'], requestId: 'r1' } },
    });

    const error = await api.post('/transactions', {}).catch((err) => err);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Validation failed');
    expect(error.details).toEqual(['title is required']);
    expect(error.requestId).toBe('r1');
  });

  it('returns null for 204 No Content', async () => {
    mockFetch({ 'DELETE /transactions/1': { status: 204 } });
    expect(await api.delete('/transactions/1')).toBeNull();
  });

  it('calls the unauthorized handler on 401 when logged in', async () => {
    setToken('expired');
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch({ 'GET /auth/me': { status: 401, body: { error: 'Your session has expired' } } });

    await expect(api.get('/auth/me')).rejects.toThrow('Your session has expired');
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
