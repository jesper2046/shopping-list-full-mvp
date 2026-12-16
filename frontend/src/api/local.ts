import type { DbItem, SyncQueueEntry } from '../types/offline';

const DB_NAME = 'shoppinglist_offline';
const DB_VERSION = 2;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const request = indexedDB.open(DB_NAME, DB_VERSION);

  request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
    const db = (event.target as IDBOpenDBRequest).result as IDBDatabase;

    if (!db.objectStoreNames.contains('lists')) {
      const listsStore = db.createObjectStore('lists', { keyPath: 'id' });
      listsStore.createIndex('owner_id', 'owner_id', { unique: false });
    }

    if (!db.objectStoreNames.contains('items')) {
      const itemsStore = db.createObjectStore('items', { keyPath: 'id' });
      itemsStore.createIndex('list_id', 'list_id', { unique: false });
    }

    if (!db.objectStoreNames.contains('sync_queue')) {
      db.createObjectStore('sync_queue', { autoIncrement: true, keyPath: 'id' });
    }

    if (!db.objectStoreNames.contains('meta')) {
      db.createObjectStore('meta', { keyPath: 'key' });
    }
  };

  dbPromise = new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function getStore(storeName: string, mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const db = await openDb();
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
}

export async function getItems(listId: number): Promise<DbItem[]> {
  const store = await getStore('items', 'readonly');
  const index = store.index('list_id');
  return new Promise((resolve, reject) => {
    const request = index.getAll(listId);
    request.onsuccess = () => resolve(request.result as DbItem[]);
    request.onerror = () => reject(request.error);
  });
}

export async function saveItem(item: DbItem): Promise<void> {
  const store = await getStore('items', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.put(item);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function saveList(list: any): Promise<void> {
  const store = await getStore('lists', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.put(list);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getLists(): Promise<any[]> {
  const store = await getStore('lists', 'readonly');
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteListLocally(id: number): Promise<void> {
  const store = await getStore('lists', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function deleteItemLocally(id: number): Promise<void> {
  const store = await getStore('items', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getMeta(key: string): Promise<string | null> {
  const store = await getStore('meta', 'readonly');
  return new Promise((resolve, reject) => {
    const request = store.get(key);
    request.onsuccess = () => {
      const result = request.result as { value: string } | undefined;
      resolve(result ? result.value : null);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function setMeta(key: string, value: string): Promise<void> {
  const store = await getStore('meta', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.put({ key, value });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function enqueue(op: Omit<SyncQueueEntry, 'id'>): Promise<number> {
  const store = await getStore('sync_queue', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.add(op);
    request.onsuccess = () => resolve(request.result as number);
    request.onerror = () => reject(request.error);
  });
}

export async function getQueue(): Promise<SyncQueueEntry[]> {
  const store = await getStore('sync_queue', 'readonly');
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => {
      const result = request.result as SyncQueueEntry[];
      result.sort((a, b) => a.created_at.localeCompare(b.created_at));
      resolve(result);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function removeFromQueue(id: number): Promise<void> {
  const store = await getStore('sync_queue', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function updateAttempt(queueId: number, attempts: number, lastError: string | null): Promise<void> {
  const store = await getStore('sync_queue', 'readwrite');
  return new Promise((resolve, reject) => {
    const request = store.get(queueId);
    request.onsuccess = () => {
      const entry = request.result as SyncQueueEntry;
      entry.attempts = attempts;
      entry.last_error = lastError;
      const updReq = store.put(entry);
      updReq.onsuccess = () => resolve();
      updReq.onerror = () => reject(updReq.error);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function generateClientId(): Promise<string> {
  return crypto.randomUUID();
}
