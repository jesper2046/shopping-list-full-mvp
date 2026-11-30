import { useState, useEffect, useCallback } from 'react';
import { getLists, createList as apiCreateList, deleteList as apiDeleteList } from '../api/lists';
import type { List } from '../types';

export function useLists(token: string | null) {
  const [lists, setLists] = useState<List[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLists = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await getLists();
      setLists(data.lists || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const createList = useCallback(async (name: string) => {
    if (!token || !name.trim()) return;
    const data = await apiCreateList(name.trim());
    setLists((prev) => [data.list, ...prev]);
  }, [token]);

  const deleteList = useCallback(async (listId: number) => {
    if (!token) return;
    await apiDeleteList(listId);
    setLists((prev) => prev.filter((l) => l.id !== listId));
  }, [token]);

  return { lists, loading, loadLists, createList, deleteList };
}