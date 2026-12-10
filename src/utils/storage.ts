import type { AcceptanceDB, MediaMap } from '../types/acceptance';
import { createDefaultSnapshot, createId, normalizeLegacySnapshot } from './acceptanceRules';

const STORAGE_KEY = 'vfsa2';
const LEGACY_STORAGE_KEY = 'vfsa';
const THEME_KEY = 'vfsa_theme';

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage access issues
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadDB(): AcceptanceDB {
  let db: AcceptanceDB = { cur: '', ids: [], s: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AcceptanceDB>;
      if (parsed && Array.isArray(parsed.ids) && parsed.s && typeof parsed.s === 'object') {
        const normalizedSites: AcceptanceDB['s'] = {};
        for (const id of parsed.ids) {
          normalizedSites[id] = parsed.s[id] ? normalizeLegacySnapshot(parsed.s[id]) : null;
        }
        db = {
          cur: typeof parsed.cur === 'string' ? parsed.cur : '',
          ids: parsed.ids.filter((id): id is string => typeof id === 'string' && id.length > 0),
          s: normalizedSites,
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }

  if (!db.ids.length) {
    let legacy: unknown = null;
    try {
      const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawLegacy) legacy = JSON.parse(rawLegacy);
    } catch {
      // ignore
    }
    const id = createId('s');
    db = {
      cur: id,
      ids: [id],
      s: { [id]: legacy ? normalizeLegacySnapshot(legacy) : createDefaultSnapshot() },
    };
  }

  if (!db.ids.includes(db.cur)) {
    db.cur = db.ids[0];
  }

  if (!db.s[db.cur]) {
    db.s[db.cur] = createDefaultSnapshot();
  }

  return db;
}

export function saveDB(db: AcceptanceDB): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openMediaDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open('vfsa', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('m')) {
        req.result.createObjectStore('m');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function runIDB<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => T,
): Promise<T> {
  return openMediaDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction('m', mode);
        const result = fn(tx.objectStore('m'));
        tx.oncomplete = () => resolve(result);
        tx.onerror = tx.onabort = () => reject(tx.error);
      }),
  );
}

function siteKeyRange(siteId: string): IDBKeyRange {
  return IDBKeyRange.bound(`${siteId}/`, `${siteId}/\uffff`);
}

export async function putSiteMedia(
  siteId: string,
  bucketId: string,
  files: File[],
): Promise<void> {
  await runIDB('readwrite', (store) => {
    const key = `${siteId}/${bucketId}`;
    if (files.length > 0) {
      store.put(files, key);
    } else {
      store.delete(key);
    }
  });
}

export async function deleteSiteMedia(siteId: string): Promise<void> {
  try {
    await runIDB('readwrite', (store) => {
      store.delete(siteKeyRange(siteId));
    });
  } catch {
    // ignore
  }
}

export async function getSiteMedia(siteId: string): Promise<MediaMap> {
  try {
    const requests = await runIDB('readonly', (store) => ({
      keys: store.getAllKeys(siteKeyRange(siteId)),
      values: store.getAll(siteKeyRange(siteId)),
    }));
    const media: MediaMap = {};
    const keys = requests.keys.result || [];
    const values = requests.values.result || [];
    keys.forEach((rawKey, idx) => {
      const bucketId = String(rawKey).split('/')[1];
      if (bucketId && Array.isArray(values[idx])) {
        media[bucketId] = values[idx] as File[];
      }
    });
    return media;
  } catch {
    return {};
  }
}
