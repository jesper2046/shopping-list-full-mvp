import { useState, useCallback } from 'react';
import { getItems, addItem as apiAddItem, updateItem as apiUpdateItem, deleteItem as apiDeleteItem } from '../api/lists';
import type { Item } from '../types';

interface UseItemsReturn {
  items: Item[];
  loading: boolean;
  loadItems: (listId: number) => Promise<void>;
  addItem: (listId: number, name: string) => Promise<void>;
  toggleItem: (listId: number, itemId: number, completed: 0 | 1) => Promise<void>;
  toggleStarred: (listId: number, itemId: number, starred: 0 | 1) => Promise<void>;
  deleteItem: (listId: number, itemId: number) => Promise<void>;
  updateItem: (listId: number, itemId: number, data: { completed?: 0 | 1; starred?: 0 | 1; name?: string }) => Promise<void>;
}

const getToken = () => localStorage.getItem('token');

export function useItems(): UseItemsReturn {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);

  const loadItems = useCallback(async (listId: number) => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const data = await getItems(listId);
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  const addItem = useCallback(async (listId: number, name: string) => {
    const token = getToken();
    if (!token || !name.trim()) return;
    const data = await apiAddItem(listId, name.trim());
    setItems((prev) => [data.item, ...prev]);
  }, []);

  const updateItem = useCallback(async (listId: number, itemId: number, data: { completed?: 0 | 1; starred?: 0 | 1 }) => {
    const token = getToken();
    if (!token) return;
    await apiUpdateItem(listId, itemId, data);
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, ...data } : item
      )
    );
  }, []);

  const toggleItem = useCallback(async (listId: number, itemId: number, completed: 0 | 1) => {
    await updateItem(listId, itemId, { completed });
  }, [updateItem]);

  const toggleStarred = useCallback(async (listId: number, itemId: number, starred: 0 | 1) => {
    await updateItem(listId, itemId, { starred });
  }, [updateItem]);

  const deleteItem = useCallback(async (listId: number, itemId: number) => {
    const token = getToken();
    if (!token) return;
    await apiDeleteItem(listId, itemId);
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  }, []);

  return { items, loading, loadItems, addItem, toggleItem, toggleStarred, deleteItem, updateItem };
}