import type {
  NewTranslationHistoryEntry,
  TranslationHistoryEntry,
} from '@/types/translation-history';
import { openDB, type DBSchema } from 'idb';

const DB_NAME = 'text-translator';
const DB_VERSION = 1;
const STORE_NAME = 'translations';

export const MAX_HISTORY_ENTRIES = 50;

interface TranslationHistoryDB extends DBSchema {
  translations: {
    key: string;
    value: TranslationHistoryEntry;
    indexes: {
      'by-created-at': number;
    };
  };
}

function getDatabase() {
  return openDB<TranslationHistoryDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore(STORE_NAME, {
        keyPath: 'id',
      });

      store.createIndex('by-created-at', 'createdAt');
    },
  });
}

export async function getHistory(): Promise<TranslationHistoryEntry[]> {
  const db = await getDatabase();

  try {
    const entries = await db.getAllFromIndex(STORE_NAME, 'by-created-at');

    return entries.reverse();
  } finally {
    db.close();
  }
}

export async function saveTranslation(
  input: NewTranslationHistoryEntry,
): Promise<TranslationHistoryEntry> {
  const entry: TranslationHistoryEntry = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
  };

  const db = await getDatabase();

  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');

    await tx.store.put(entry);

    const keys = await tx.store.index('by-created-at').getAllKeys();

    const excess = keys.length - MAX_HISTORY_ENTRIES;

    if (excess > 0) {
      for (const key of keys.slice(0, excess)) {
        await tx.store.delete(key);
      }
    }

    await tx.done;

    return entry;
  } finally {
    db.close();
  }
}

export async function deleteTranslation(id: string): Promise<void> {
  const db = await getDatabase();

  try {
    await db.delete(STORE_NAME, id);
  } finally {
    db.close();
  }
}

export async function clearHistory(): Promise<void> {
  const db = await getDatabase();

  try {
    await db.clear(STORE_NAME);
  } finally {
    db.close();
  }
}
