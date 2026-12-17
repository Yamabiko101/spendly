import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getToken, setToken, setUnauthorizedHandler } from '../api/client.js';
import { authApi } from '../api/endpoints.js';

const AuthContext = createContext(null);

/**
 * Keeps the logged-in user for the whole app.
 * status: "loading" (checking the saved token) -> "authenticated" or "anonymous".
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'anonymous'));

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('anonymous');
  }, []);

  // When any request gets a 401 (expired token), log out.
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  // On start: if there is a saved token, ask the server who we are.
  useEffect(() => {
    if (!getToken()) return;
    authApi
      .me()
      .then(({ user: me }) => {
        setUser(me);
        setStatus('authenticated');
      })
      .catch(() => logout());
  }, [logout]);

  const startSession = useCallback(({ user: newUser, token }) => {
    setToken(token);
    setUser(newUser);
    setStatus('authenticated');
  }, []);

  const login = useCallback(async (credentials) => startSession(await authApi.login(credentials)), [startSession]);
  const register = useCallback(async (data) => startSession(await authApi.register(data)), [startSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      currency: user?.currency ?? 'USD',
      login,
      register,
      logout,
      setUser,
      startSession,
    }),
    [user, status, login, register, logout, startSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
