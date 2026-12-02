import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { login as apiLogin, register as apiRegister, me as apiMe } from '../api/auth';
import type { User } from '../types';

interface AuthContextType {
  token: string | null;
  user: User | null;
  view: 'landing' | 'login' | 'register' | 'lists' | 'items' | 'search' | 'admin';
  setView: (view: 'landing' | 'login' | 'register' | 'lists' | 'items' | 'search' | 'admin') => void;
  login: (username: string, password: string) => Promise<User | null>;
  register: (data: { username: string; email: string; password: string; fullName: string }) => Promise<User | null>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'landing' | 'login' | 'register' | 'lists' | 'items' | 'search' | 'admin'>('landing');
  const [isAuthFlow, setIsAuthFlow] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (token && !user && !isAuthFlow) {
      apiMe()
        .then((data) => {
          if (mounted) {
            setUser(data.user);
            if (data.user.username === 'admin') setView('admin');
            else setView('lists');
          }
        })
        .catch(() => {
          if (mounted) {
            localStorage.removeItem('token');
            setToken(null);
            setView('landing');
          }
        });
    }
    return () => { mounted = false; };
  }, [token, user, isAuthFlow]);

  const login = useCallback(async (username: string, password: string): Promise<User | null> => {
    setIsAuthFlow(true);
    try {
      const data = await apiLogin(username, password);
      localStorage.setItem('token', data.token);
      setToken(data.token);
      const meData = await apiMe();
      setUser(meData.user);
      setView(meData.user.username === 'admin' ? 'admin' : 'lists');
      return meData.user;
    } finally {
      setIsAuthFlow(false);
    }
  }, []);

  const register = useCallback(async (data: {
    username: string;
    email: string;
    password: string;
    fullName: string;
  }): Promise<User | null> => {
    setIsAuthFlow(true);
    try {
      console.log('useAuth.register: starting registration for', data.username);
      const res = await apiRegister(data);
      console.log('useAuth.register: apiRegister returned:', res);
      localStorage.setItem('token', res.token);
      setToken(res.token);
      const meData = await apiMe();
      console.log('useAuth.register: apiMe returned:', meData);
      setUser(meData.user);
      setView(meData.user.username === 'admin' ? 'admin' : 'lists');
      console.log('useAuth.register: returning user:', meData.user);
      return meData.user;
    } finally {
      setIsAuthFlow(false);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setView('landing');
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, view, setView, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}