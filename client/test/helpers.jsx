import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { ToastProvider } from '../src/context/ToastContext.jsx';

/**
 * Renders a component inside the same providers the app uses (router, auth, toasts).
 *   renderWithApp(<LoginPage />, { route: '/login' })
 */
export function renderWithApp(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <ToastProvider>{ui}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

/**
 * Replaces window.fetch with a fake one. `routes` maps "METHOD /path" to a response:
 *   mockFetch({ 'POST /auth/login': { status: 200, body: { token: 'x', user } } })
 * Returns the vi.fn(), so tests can check what was sent.
 */
export function mockFetch(routes) {
  const fn = vi.fn(async (url, options = {}) => {
    const path = new URL(url).pathname.replace(/^\/api/, '');
    const key = `${options.method ?? 'GET'} ${path}`;
    const route = routes[key];
    if (!route) throw new Error(`No fake response for ${key}`);
    const { status = 200, body = {} } = typeof route === 'function' ? route(options) : route;
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

export const CATEGORIES = [
  { id: 'food', name: 'Food', kind: 'expense', color: 'green', icon: '🍎', archived: false },
  { id: 'fun', name: 'Fun', kind: 'expense', color: 'pink', icon: '🎬', archived: false },
  { id: 'old', name: 'Old stuff', kind: 'expense', color: 'gray', icon: '📦', archived: true },
  { id: 'salary', name: 'Salary', kind: 'income', color: 'green', icon: '💼', archived: false },
];
