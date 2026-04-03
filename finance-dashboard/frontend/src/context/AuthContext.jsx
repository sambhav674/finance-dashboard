import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client, { setAuthToken } from '../api/client.js';

const STORAGE_KEY = 'finance_auth';

const AuthContext = createContext(null);

const ROLE = { viewer: 1, analyst: 2, admin: 3 };

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token && parsed?.user) {
          setTokenState(parsed.token);
          setUser(parsed.user);
          setAuthToken(parsed.token);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    const id = client.interceptors.response.use(
      (res) => res,
      (err) => {
        const url = err.config?.url || '';
        if (err.response?.status === 401 && (url.includes('/auth/login') || url.includes('/auth/register'))) {
          return Promise.reject(err);
        }
        if (err.response?.status === 401) {
          localStorage.removeItem(STORAGE_KEY);
          setAuthToken(null);
          setUser(null);
          setTokenState(null);
          if (!window.location.pathname.startsWith('/login')) {
            navigate('/login', { replace: true });
          }
        }
        return Promise.reject(err);
      }
    );
    return () => client.interceptors.response.eject(id);
  }, [navigate]);

  const persist = useCallback((nextUser, nextToken) => {
    const payload = { user: nextUser, token: nextToken };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setUser(nextUser);
    setTokenState(nextToken);
    setAuthToken(nextToken);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { data } = await client.post('/auth/login', { email, password });
      persist(data.data.user, data.data.token);
      return data;
    },
    [persist]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuthToken(null);
    setUser(null);
    setTokenState(null);
    navigate('/login', { replace: true });
  }, [navigate]);

  const canDo = useCallback(
    (action) => {
      if (!user || user.status !== 'active') return false;
      const level = ROLE[user.role] ?? 0;
      switch (action) {
        case 'view':
          return level >= ROLE.viewer;
        case 'create':
        case 'edit':
          return level >= ROLE.analyst;
        case 'delete':
          return level >= ROLE.admin;
        case 'manageUsers':
          return level >= ROLE.admin;
        case 'trends':
        case 'insights':
          return level >= ROLE.analyst;
        default:
          return false;
      }
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      login,
      logout,
      persist,
      canDo,
      isAuthenticated: !!(token && user),
    }),
    [user, token, ready, login, logout, persist, canDo]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
