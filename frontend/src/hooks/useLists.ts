import { useState, useEffect, useCallback } from 'react';
import { getLists, createList as apiCreateList, deleteList as apiDeleteList } from '../api/lists';
import type { List } from '../types';

export function useLists() {
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(false);

  const getToken = () => localStorage.getItem('token');

  const loadLists = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const data = await getLists();
      setLists(data.lists || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const createList = useCallback(async (name: string) => {
    const token = getToken();
    if (!token || !name.trim()) return;
    const list = await apiCreateList(name.trim());
    setLists((prev) => [{ ...list, item_count: 0 }, ...prev]);
  }, []);

  const deleteList = useCallback(async (listId: number) => {
    const token = getToken();
    if (!token) return;
    await apiDeleteList(listId);
    setLists((prev) => prev.filter((l) => l.id !== listId));
  }, []);

  return { lists, loading, loadLists, createList, deleteList };
}