/** Warstwa IndexedDB: baza „myactivity”, magazyny „acts” (aktywności) i „meta” (ustawienia). */
let dbp: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('myactivity', 1);
        r.onupgradeneeded = () => {
          r.result.createObjectStore('acts', { keyPath: 'id' });
          r.result.createObjectStore('meta', { keyPath: 'k' });
        };
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    });
    dbp.catch(() => { dbp = null; });
  }
  return dbp;
}

export function run<T = unknown>(store: 'acts' | 'meta', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | undefined): Promise<T> {
  return openDb().then((db) => new Promise<T>((res, rej) => {
    const t = db.transaction(store, mode);
    const q = fn(t.objectStore(store));
    t.oncomplete = () => res((q ? q.result : undefined) as T);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('Transakcja przerwana'));
  }));
}

export const getMeta = <T>(k: string, d: T): Promise<T> =>
  run<{ k: string; v: T } | undefined>('meta', 'readonly', (s) => s.get(k)).then((r) => (r ? r.v : d));
export const setMeta = (k: string, v: unknown) => run('meta', 'readwrite', (s) => s.put({ k, v }));
export const getAllActs = <T>() => run<T[]>('acts', 'readonly', (s) => s.getAll());
export const putAct = (a: unknown) => run('acts', 'readwrite', (s) => s.put(a));
export const deleteAct = (id: string) => run('acts', 'readwrite', (s) => s.delete(id));
