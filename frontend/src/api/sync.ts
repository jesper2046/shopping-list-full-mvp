import { getQueue as localGetQueue, removeFromQueue, updateAttempt, saveItem, getItems, deleteItemLocally } from './local';

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS = [1000, 2000, 4000]; // ms

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getQueue(): Promise<any[]> {
  return localGetQueue();
}

export async function syncAll(): Promise<void> {
  const queue = await getQueue();
  if (queue.length === 0) return;

  // Sortera på created_at för att bearbeta i rätt ordning
  const sorted = [...queue].sort((a, b) => a.created_at.localeCompare(b.created_at));

  for (const entry of sorted) {
    await processEntry(entry);
  }
}

async function processEntry(entry: any): Promise<void> {
  let attempts = entry.attempts + 1;

  try {
    const res = await fetch(entry.path, {
      method: entry.method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`,
      },
      body: entry.method !== 'DELETE' ? JSON.stringify(entry.payload) : undefined,
    });

    if (res.ok) {
      await removeFromQueue(entry.id);

      if (entry.method === 'POST' || entry.method === 'PATCH') {
        const data = await res.json().catch(() => null);
        if (data && data.item) {
          if (entry.method === 'POST' && entry.related_client_id) {
            const localItems = await getItems(data.item.list_id);
            const pendingItem = localItems.find(
              (item) => item.clientId === entry.related_client_id && item.id !== data.item.id
            );
            if (pendingItem) await deleteItemLocally(pendingItem.id);
          }
          await saveItem({
            ...data.item,
            clientId: entry.related_client_id || undefined,
            dirty: false,
            deleted: false,
          } as any);
        } else if (entry.method === 'PATCH') {
          const match = entry.path.match(/^\/api\/lists\/(\d+)\/items\/(\d+)$/);
          if (match) {
            const localItems = await getItems(Number(match[1]));
            const existingItem = localItems.find((item) => item.id === Number(match[2]));
            if (existingItem) {
              await saveItem({ ...existingItem, ...entry.payload, dirty: false, deleted: false } as any);
            }
          }
        }
      } else if (entry.method === 'DELETE') {
        const match = entry.path.match(/^\/api\/lists\/\d+\/items\/(\d+)$/);
        if (match) await deleteItemLocally(Number(match[1]));
      }
      return;
    }

    // HTTP-fel — retry
    if (attempts >= MAX_ATTEMPTS) {
      await removeFromQueue(entry.id);
      await updateAttempt(entry.id, attempts, `HTTP ${res.status}`);
      return;
    }
    await updateAttempt(entry.id, attempts, `HTTP ${res.status}`);
    await delay(RETRY_DELAYS[Math.min(attempts - 1, RETRY_DELAYS.length - 1)]);
    await processEntry({ ...entry, attempts });
  } catch (err: any) {
    if (attempts >= MAX_ATTEMPTS) {
      await removeFromQueue(entry.id);
      await updateAttempt(entry.id, attempts, err?.message || 'Unknown error');
      return;
    }
    await updateAttempt(entry.id, attempts, err?.message || 'Unknown error');
    await delay(RETRY_DELAYS[Math.min(attempts - 1, RETRY_DELAYS.length - 1)]);
    await processEntry({ ...entry, attempts });
  }
}

export async function processQueue(): Promise<void> {
  const queue = await getQueue();
  if (queue.length === 0) return;
  await syncAll();
}
