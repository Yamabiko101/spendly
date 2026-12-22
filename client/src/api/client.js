// The ONE place that calls fetch(). Every api/*.js file uses request().

const rawApiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000/api' : '/api');
const API_URL = rawApiUrl.replace(/\/+$/, '');
const TOKEN_KEY = 'spendly.token';

// An error from the API, with the server's message, details and request id.
export class ApiError extends Error {
  constructor(status, message, details = [], requestId = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

// ---------- token storage ----------
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Private mode or blocked storage: the user just has to log in again next time.
  }
}

// AuthContext registers a function here to log the user out when the API says 401.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Builds "?month=2026-11&category=x", skipping empty values.
export function toQueryString(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

/**
 * Sends a request and returns the parsed response.
 * fetch() does NOT throw on 400 or 500, so we check response.ok ourselves.
 */
export async function request(path, { method = 'GET', body, query, raw = false, signal } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_URL}${path}${toQueryString(query)}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 204) return null;

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && token) onUnauthorized();
    throw new ApiError(
      response.status,
      data.error || `Request failed (${response.status})`,
      data.details || [],
      data.requestId || response.headers.get('X-Request-Id'),
    );
  }

  return raw ? response.text() : response.json();
}

export const api = {
  get: (path, query, options) => request(path, { query, ...options }),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};
