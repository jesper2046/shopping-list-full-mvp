import { useState, useEffect, useCallback } from 'react';
import { getLists as apiGetLists, createList as apiCreateList, deleteList as apiDeleteList } from '../api/lists';
import { getLists as localGetLists, saveList as localSaveList } from '../api/local';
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
      // 1. Läs först från IndexedDB (förladdad data)
      const localLists = await localGetLists();
      console.log('useLists.loadLists: IndexedDB listor:', localLists.length, localLists);
      if (localLists.length > 0) {
        setLists(localLists);
      }

      // 2. Försök hämta från servern
      const result = await apiGetLists();
      if (result.data && !result.fromCache) {
        const serverLists = result.data.lists || [];
        setLists(serverLists);
        // Spara till IndexedDB för offline-läsning
        await Promise.all(serverLists.map((list) => localSaveList(list)));
      } else if (result.error && localLists.length === 0) {
        setLists([]);
      }
    } catch (e) {
      // Fel - behåll lokala data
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

    const tempId = -Date.now();
    const optimisticList = { id: tempId, name: name.trim(), owner_id: 0, item_count: 0 };

    // Optimistic: visa direkt i UI och spara till IndexedDB
    setLists((prev) => [optimisticList, ...prev]);
    await localSaveList(optimisticList);
    console.log('useLists.createList: Sparad till IndexedDB:', optimisticList);

    try {
      const list = await apiCreateList(name.trim());
      // Ersätt den temporära listan med den riktiga från servern
      setLists((prev) => prev.map((l) => l.id === tempId ? { ...list, item_count: 0 } : l));
      await localSaveList({ ...list, item_count: 0 });
    } catch (e) {
      // Förbli med den temporära listan tills synkning
    }
  }, []);

  const deleteList = useCallback(async (listId: number) => {
    const token = getToken();
    if (!token) return;
    await apiDeleteList(listId);
    setLists((prev) => prev.filter((l) => l.id !== listId));
    // Markera som borttagen i IndexedDB
    const listToDelete = lists.find((l) => l.id === listId);
    if (listToDelete) {
      await localSaveList({ ...listToDelete, deleted: true, dirty: true });
    }
  }, [lists]);

  return { lists, loading, loadLists, createList, deleteList };
};
