import { fetchApi } from './client';
import type { AuthResponse, User } from '../types';

export const login = (username: string, password: string) =>
  fetchApi<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

export const register = (data: {
  username: string;
  email: string;
  password: string;
  fullName: string;
}) =>
  fetchApi<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const me = () => fetchApi<{ user: User }>('/api/auth/me');

export const changePassword = (currentPassword: string, newPassword: string) =>
  fetchApi<{ ok: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });