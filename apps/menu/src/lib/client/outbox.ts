"use client";
/**
 * The POS outbox: orders and cash payments made while the connection is down wait here (IndexedDB)
 * and are sent in order when it's back. Each carries a clientKey so the server records it only once.
 */
export type Queued = { key: string; url: string; body: Record<string, unknown>; label: string; tabId: string; at: number };
const DB = "tablewise", STORE = "outbox";

function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "key" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await idb();
  return new Promise((res, rej) => { const t = db.transaction(STORE, mode); const q = fn(t.objectStore(STORE)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
}
export const newKey = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^\w-]/g, "");
export const queue = (q: Queued) => tx("readwrite", (s) => s.put(q));
export const queued = async () => ((await tx<Queued[]>("readonly", (s) => s.getAll() as IDBRequest<Queued[]>)) ?? []).sort((a, b) => a.at - b.at);
const drop = (key: string) => tx("readwrite", (s) => s.delete(key));

/** True when the request never reached the server (no connection), as opposed to the server saying no. */
export const isOffline = (e: unknown) => !navigator.onLine || e instanceof TypeError;

let flushing = false;
/** Sends everything waiting, oldest first. Stops at the first network failure; drops items the server refuses (and reports them). */
export async function flush(onRefused: (q: Queued, error: string) => void) {
  if (flushing || !navigator.onLine) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const q of await queued()) {
      let res: Response;
      try { res = await fetch(q.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q.body) }); } catch { break; }
      if (res.status === 401) break;
      if (!res.ok) onRefused(q, ((await res.json().catch(() => ({}))) as { error?: string }).error ?? `Error ${res.status}`);
      await drop(q.key);
      sent++;
    }
  } finally { flushing = false; }
  return sent;
}
