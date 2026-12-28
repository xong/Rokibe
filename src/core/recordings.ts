/** Eigene Aufnahmen der Eltern, gespeichert in IndexedDB auf dem Gerät. */

export interface OwnStory { id: string; title: string; animal: string; blob: Blob }

let db: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('rokibe', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('pages'); // Schlüssel "geschichte/seite" → Blob
      req.result.createObjectStore('own', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db;
}

async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await open()).transaction(store, mode);
  const req = fn(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    // Erst am Ende der Transaktion ist wirklich gespeichert.
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const pageKey = (story: string, page: string): string => `${story}/${page}`;
export const loadPage = (key: string): Promise<Blob | undefined> => run<Blob | undefined>('pages', 'readonly', (s) => s.get(key)).catch(() => undefined);
export const savePage = (key: string, blob: Blob) => run('pages', 'readwrite', (s) => s.put(blob, key));
export const deletePage = (key: string) => run('pages', 'readwrite', (s) => s.delete(key));
export const pageKeys = (): Promise<string[]> => run('pages', 'readonly', (s) => s.getAllKeys() as IDBRequest<string[]>).catch(() => []);
export const ownStories = (): Promise<OwnStory[]> => run<OwnStory[]>('own', 'readonly', (s) => s.getAll()).catch(() => []);
export const saveOwn = (story: OwnStory) => run('own', 'readwrite', (s) => s.put(story));
export const deleteOwn = (id: string) => run('own', 'readwrite', (s) => s.delete(id));

/** Nimmt über das Mikrofon auf. Der Rückgabewert beendet die Aufnahme und liefert den Ton. */
export async function record(): Promise<() => Promise<Blob>> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.start();
  return () => new Promise((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorder.stop();
  });
}

/** Spielt eine Aufnahme ab. `done` endet auch bei Abbruch oder Fehler. */
export function playBlob(blob: Blob): { done: Promise<void>; stop: () => void } {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  let stop = () => {};
  const done = new Promise<void>((resolve) => {
    stop = () => {
      audio.pause();
      URL.revokeObjectURL(url);
      resolve();
    };
    audio.onended = audio.onerror = () => stop();
    audio.play().catch(() => stop());
  });
  return { done, stop: () => stop() };
}
