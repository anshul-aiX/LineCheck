import type { Review } from './review';

// Finished reviews kept on this device (IndexedDB), so opening the same game again needs no engine time.
const DB = 'linecheck-cache';
const STORE = 'reviews';
const KEEP = 80;

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** A short fingerprint of the game and the analysis depth. */
export function fingerprint(text: string): string {
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < text.length; i++) {
    a = (a * 33) ^ text.charCodeAt(i);
    b = (b * 31 + text.charCodeAt(i)) | 0;
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}${text.length.toString(36)}`;
}

export async function getCachedReview(key: string): Promise<Review | undefined> {
  try {
    const db = await open();
    return await new Promise((resolve) => {
      const request = db.transaction(STORE).objectStore(STORE).get(fingerprint(key));
      request.onsuccess = () => resolve(request.result?.review);
      request.onerror = () => resolve(undefined);
    });
  } catch {
    return undefined;
  }
}

export async function putCachedReview(key: string, review: Review): Promise<void> {
  try {
    const db = await open();
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE);
    store.put({ review, at: Date.now() }, fingerprint(key));
    // Keep only the most recent reviews.
    const all = store.openCursor();
    const entries: { key: IDBValidKey; at: number }[] = [];
    all.onsuccess = () => {
      const cursor = all.result;
      if (cursor) {
        entries.push({ key: cursor.key, at: cursor.value.at });
        cursor.continue();
      } else if (entries.length > KEEP) {
        entries.sort((x, y) => x.at - y.at).slice(0, entries.length - KEEP).forEach((e) => store.delete(e.key));
      }
    };
  } catch {
    // Storage unavailable: the review still works, it is just not kept.
  }
}
