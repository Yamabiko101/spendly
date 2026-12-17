import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { getToken } from '../src/api/client.js';
import { LoginPage } from '../src/pages/LoginPage.jsx';
import { RegisterPage, validateRegister } from '../src/pages/RegisterPage.jsx';
import { mockFetch, renderWithApp } from './helpers.jsx';

const USER = { id: 'u1', name: 'Alex Rivera', email: 'alex@test.dev', currency: 'USD' };

function renderLogin() {
  return renderWithApp(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>Dashboard page</p>} />
    </Routes>,
    { route: '/login' },
  );
}

describe('LoginPage', () => {
  it('logs in, saves the token and goes to the dashboard', async () => {
    const fetch = mockFetch({ 'POST /auth/login': { body: { user: USER, token: 'token-123' } } });
    renderLogin();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Email'), 'alex@test.dev');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(getToken()).toBe('token-123');
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ email: 'alex@test.dev', password: 'password123' });
  });

  it('shows the server message for a wrong password', async () => {
    mockFetch({ 'POST /auth/login': { status: 401, body: { error: 'Email or password is incorrect' } } });
    renderLogin();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Email'), 'alex@test.dev');
    await user.type(screen.getByLabelText('Password'), 'wrong-pass');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    expect(getToken()).toBeNull();
  });

  it('does not call the API with empty fields', async () => {
    const fetch = mockFetch({});
    renderLogin();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Enter your email and password');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('RegisterPage', () => {
  it('validates before sending', () => {
    expect(validateRegister({ name: '', email: 'nope', password: '123' })).toEqual({
      name: 'Tell us your name',
      email: 'Enter a valid email',
      password: 'Use at least 8 characters',
    });
  });

  it('shows field errors', async () => {
    renderWithApp(<RegisterPage />, { route: '/register' });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Tell us your name')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters')).toBeInTheDocument();
  });
});
