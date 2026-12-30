// src/core/storage/local.ts — the browser's storage, and what stands in for it on an iPhone (#360).

/** Only the subset of the Web Storage API we use; tests pass a Map-backed fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * The browser's localStorage, or null where there is none (Node, SSR) or reading
 * it throws (storage blocked).
 */
export function browserStorage(): StorageLike | null {
  if (mirrored) return mirrored;
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

// In the iOS app, localStorage with every write and delete also kept in a native
// file (nativeMirror.ts). Installed once at boot, before any save is read. Never set
// on the web or Android.
let mirrored: StorageLike | null = null;

/** Hand out `storage` from browserStorage() from now on (null: localStorage again). */
export function setMirroredStorage(storage: StorageLike | null): void {
  mirrored = storage;
}

/** Every key in the browser's localStorage (for the mirror's first copy). [] when there is none. */
export function browserStorageKeys(): string[] {
  if (typeof localStorage === 'undefined') return [];
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key !== null) keys.push(key);
  }
  return keys;
}
