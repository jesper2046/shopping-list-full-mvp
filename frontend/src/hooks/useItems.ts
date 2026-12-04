import { useState, useCallback, useEffect } from 'react';
import { getItems as apiGetItems, addItem as apiAddItem, updateItem as apiUpdateItem, deleteItem as apiDeleteItem } from '../api/lists';
import { getItems as localGetItems, saveItem as localSaveItem, deleteItemLocally as localDeleteItem, enqueue as localEnqueue, removeFromQueue } from '../api/local';
import type { Item } from '../types';

interface UseItemsReturn {
  items: Item[];
  loading: boolean;
  loadItems: (listId: number, silent?: boolean) => Promise<void>;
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

  const loadItems = useCallback(async (listId: number, silent = false) => {
    const token = getToken();
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      // 1. Läs först från IndexedDB (förladdad data)
      const localItems = await localGetItems(listId);
      const toItem = (item: (typeof localItems)[number]): Item => ({
        id: item.id,
        list_id: item.list_id,
        name: item.name,
        completed: item.completed,
        starred: item.starred,
        created_at: item.created_at,
        updated_at: item.updated_at,
        created_by: undefined,
        list_name: undefined,
        deleted: item.deleted,
        dirty: item.dirty,
        clientId: item.clientId,
      });
      if (!silent && localItems.length > 0) {
        setItems(localItems.filter((item) => !item.deleted).map(toItem));
      }

      // 2. Försök hämta från servern
      const result = await apiGetItems(listId);
      if (result.data && !result.fromCache) {
        const serverItems = result.data.items.map((item: Item) => ({
          ...item,
          dirty: false,
          deleted: false,
        }));
        const pendingLocalItems = localItems.filter((item) => item.dirty);
        const pendingIds = new Set(pendingLocalItems.map((item) => item.id));
        const mergedServerItems = serverItems.filter((item: Item) => !pendingIds.has(item.id));
        setItems([
          ...pendingLocalItems.filter((item) => !item.deleted).map(toItem),
          ...mergedServerItems,
        ]);
        await Promise.all(mergedServerItems.map((item: Item) => localSaveItem(item as any)));
      } else if (result.error && localItems.length === 0) {
        setItems([]);
      }
    } catch (e) {
      // Fel - behåll lokala data
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const addItem = useCallback(async (listId: number, name: string) => {
    const token = getToken();
    if (!token || !name.trim()) return;

    const clientId = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `offline-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const now = new Date().toISOString();
    const localItem: Item = {
      id: -Date.now(),
      list_id: listId,
      name: name.trim(),
      completed: 0,
      starred: 0,
      created_at: now,
      updated_at: now,
      deleted: false,
      dirty: true,
      clientId,
    };

    // Optimistic update
    setItems((prev) => [localItem, ...prev]);

    // Spara till IndexedDB
    await localSaveItem(localItem as any);

    // Köa för synkning
    const queueId = await localEnqueue({
      type: 'update_item',
      path: `/api/lists/${listId}/items`,
      method: 'POST',
      payload: { name: name.trim(), list_id: listId },
      created_at: now,
      attempts: 0,
      last_error: null,
      related_client_id: clientId,
    });

    // Försök skicka direkt
    try {
      const data = await apiAddItem(listId, name.trim());
      setItems((prev) =>
        prev.map((item) =>
          item.clientId === clientId ? { ...item, ...data.item, dirty: false } : item
        )
      );
      await localDeleteItem(localItem.id);
      await localSaveItem({ ...data.item, clientId, dirty: false, deleted: false } as any);
      await removeFromQueue(queueId);
    } catch (e) {
      // Förbli i kö - synk-motorn tar hand om det
    }
  }, []);

  const updateItem = useCallback(async (listId: number, itemId: number, data: { completed?: 0 | 1; starred?: 0 | 1; name?: string }) => {
    const token = getToken();
    const currentItem = items.find((item) => item.id === itemId);
    if (!token || !currentItem) return;

    const now = new Date().toISOString();
    const optimisticItem: Item = { ...currentItem, ...data, dirty: true, updated_at: now };

    setItems((prev) => prev.map((item) => item.id === itemId ? optimisticItem : item));
    await localSaveItem(optimisticItem as any);

    const queueId = await localEnqueue({
      type: 'update_item',
      path: `/api/lists/${listId}/items/${itemId}`,
      method: 'PATCH',
      payload: data,
      created_at: now,
      attempts: 0,
      last_error: null,
      related_client_id: null,
    });

    try {
      await apiUpdateItem(listId, itemId, data);
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, ...data, dirty: false } : item
        )
      );
      await localSaveItem({ ...optimisticItem, dirty: false } as any);
      await removeFromQueue(queueId);
    } catch (e) {
      // Förbli i kö
    }
  }, [items]);

  const toggleItem = useCallback(async (listId: number, itemId: number, completed: 0 | 1) => {
    await updateItem(listId, itemId, { completed });
  }, [updateItem]);

  const toggleStarred = useCallback(async (listId: number, itemId: number, starred: 0 | 1) => {
    await updateItem(listId, itemId, { starred });
  }, [updateItem]);

  const deleteItem = useCallback(async (listId: number, itemId: number) => {
    const token = getToken();
    const currentItem = items.find((item) => item.id === itemId);
    if (!token || !currentItem) return;

    const now = new Date().toISOString();
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    await localSaveItem({ ...currentItem, deleted: true, dirty: true, updated_at: now } as any);

    const queueId = await localEnqueue({
      type: 'delete_item',
      path: `/api/lists/${listId}/items/${itemId}`,
      method: 'DELETE',
      payload: {},
      created_at: now,
      attempts: 0,
      last_error: null,
      related_client_id: null,
    });

    try {
      await apiDeleteItem(listId, itemId);
      await localDeleteItem(itemId);
      await removeFromQueue(queueId);
    } catch (e) {
      // Förbli i kö
    }
  }, [items]);

  return { items, loading, loadItems, addItem, toggleItem, toggleStarred, deleteItem, updateItem };
}