import { fetchApi } from './client';
import type { AdminStats, AdminRecentEvent, AdminUser, AdminList, AdminItem, Pagination } from '../types';

export const getAdminStats = () => fetchApi<AdminStats>('/api/admin/stats');

export const getAdminRecent = (page = 1, limit = 10) =>
  fetchApi<{ recent: AdminRecentEvent[]; pagination: Pagination }>(
    `/api/admin/recent?page=${page}&limit=${limit}`
  );

export const getAdminUsers = (page = 1, limit = 10) =>
  fetchApi<{ users: AdminUser[]; pagination: Pagination }>(
    `/api/admin/users?page=${page}&limit=${limit}`
  );

export const getAdminUserLists = (userId: number, page = 1, limit = 10) =>
  fetchApi<{ lists: AdminList[]; pagination: Pagination }>(
    `/api/admin/users/${userId}/lists?page=${page}&limit=${limit}`
  );

export const getAdminLists = (page = 1, limit = 10) =>
  fetchApi<{ lists: AdminList[]; pagination: Pagination }>(
    `/api/admin/lists?page=${page}&limit=${limit}`
  );

export const getAdminItems = (page = 1, limit = 10) =>
  fetchApi<{ items: AdminItem[]; pagination: Pagination }>(
    `/api/admin/items?page=${page}&limit=${limit}`
  );