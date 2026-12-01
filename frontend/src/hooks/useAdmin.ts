import { useState, useCallback } from 'react';
import { getAdminStats, getAdminRecent, getAdminUsers, getAdminLists, getAdminItems } from '../api/admin';
import type { AdminStats, AdminRecentEvent, AdminUser, AdminList, AdminItem, Pagination } from '../types';

interface UseAdminReturn {
  // Stats
  stats: AdminStats | null;
  loadStats: () => Promise<void>;

  // Recent events
  recent: AdminRecentEvent[];
  recentPagination: Pagination | null;
  loadRecent: (page: number) => Promise<void>;

  // Users
  users: AdminUser[];
  usersPagination: Pagination | null;
  loadUsers: (page: number) => Promise<void>;

  // Lists
  lists: AdminList[];
  listsPagination: Pagination | null;
  loadLists: (page: number) => Promise<void>;

  // Items
  items: AdminItem[];
  itemsPagination: Pagination | null;
  loadItems: (page: number) => Promise<void>;

  // Loading states
  loading: boolean;
  isLoading: (key: string) => boolean;
}

export function useAdmin(token: string | null): UseAdminReturn {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  
  const isLoading = (key: string) => loading[key] === true;
  const setIsLoading = (key: string, value: boolean) => {
    setLoading(prev => ({ ...prev, [key]: value }));
  };

  // Stats
  const [stats, setStats] = useState<AdminStats | null>(null);
  const loadStats = useCallback(async () => {
    if (!token) return;
    setIsLoading('stats', true);
    try {
      const data = await getAdminStats();
      setStats(data);
    } finally {
      setIsLoading('stats', false);
    }
  }, [token]);

  // Recent
  const [recent, setRecent] = useState<AdminRecentEvent[]>([]);
  const [recentPagination, setRecentPagination] = useState<Pagination | null>(null);
  const loadRecent = useCallback(async (page = 1) => {
    if (!token) return;
    setIsLoading('recent', true);
    try {
      const data = await getAdminRecent(page, 10);
      setRecent(data.recent || []);
      setRecentPagination(data.pagination || null);
    } finally {
      setIsLoading('recent', false);
    }
  }, [token]);

  // Users
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPagination, setUsersPagination] = useState<Pagination | null>(null);
  const loadUsers = useCallback(async (page = 1) => {
    if (!token) return;
    setIsLoading('users', true);
    try {
      const data = await getAdminUsers(page, 10);
      setUsers(data.users || []);
      setUsersPagination(data.pagination || null);
    } finally {
      setIsLoading('users', false);
    }
  }, [token]);

  // Lists
  const [lists, setLists] = useState<AdminList[]>([]);
  const [listsPagination, setListsPagination] = useState<Pagination | null>(null);
  const loadLists = useCallback(async (page = 1) => {
    if (!token) return;
    setIsLoading('lists', true);
    try {
      const data = await getAdminLists(page, 10);
      setLists(data.lists || []);
      setListsPagination(data.pagination || null);
    } finally {
      setIsLoading('lists', false);
    }
  }, [token]);

  // Items
  const [items, setItems] = useState<AdminItem[]>([]);
  const [itemsPagination, setItemsPagination] = useState<Pagination | null>(null);
  const loadItems = useCallback(async (page = 1) => {
    if (!token) return;
    setIsLoading('items', true);
    try {
      const data = await getAdminItems(page, 10);
      setItems(data.items || []);
      setItemsPagination(data.pagination || null);
    } finally {
      setIsLoading('items', false);
    }
  }, [token]);

  const isAnyLoading = Object.values(loading).some(v => v === true);

  return {
    stats,
    loadStats,
    recent,
    recentPagination,
    loadRecent,
    users,
    usersPagination,
    loadUsers,
    lists,
    listsPagination,
    loadLists,
    items,
    itemsPagination,
    loadItems,
    loading: isAnyLoading,
    isLoading,
  };
}