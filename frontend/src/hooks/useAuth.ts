import { useState, useEffect, useCallback } from 'react';
import { login as apiLogin, register as apiRegister, me as apiMe } from '../api/auth';
import type { User } from '../types';

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'landing' | 'login' | 'register' | 'lists' | 'items' | 'admin'>('landing');

  useEffect(() => {
    let mounted = true;
    if (token && !user) {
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
  }, [token]);

  const login = useCallback(async (username: string, password: string): Promise<User | null> => {
    const data = await apiLogin(username, password);
    localStorage.setItem('token', data.token);
    setToken(data.token);
    // apiLogin returns minimal user, fetch full user via me()
    const meData = await apiMe();
    setUser(meData.user);
    setView(meData.user.username === 'admin' ? 'admin' : 'lists');
    return meData.user;
  }, []);

  const register = useCallback(async (data: {
    username: string;
    email: string;
    password: string;
    fullName: string;
  }): Promise<User | null> => {
    const res = await apiRegister(data);
    localStorage.setItem('token', res.token);
    setToken(res.token);
    const meData = await apiMe();
    setUser(meData.user);
    setView(meData.user.username === 'admin' ? 'admin' : 'lists');
    return meData.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setView('landing');
  }, []);

  return { token, user, view, setView, login, register, logout };
}