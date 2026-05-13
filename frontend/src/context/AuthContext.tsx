import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { AuthUser } from '../types';
import { authApi } from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const loadUser = (): AuthUser | null => {
  try {
    const raw = localStorage.getItem('chronos_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadUser);

  const persist = (u: AuthUser) => {
    localStorage.setItem('chronos_token', u.token);
    localStorage.setItem('chronos_user', JSON.stringify(u));
    setUser(u);
  };

  const login = useCallback(async (username: string, password: string) => {
    const u = await authApi.login(username, password);
    persist(u);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const u = await authApi.register(username, email, password);
    persist(u);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('chronos_token');
    localStorage.removeItem('chronos_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
