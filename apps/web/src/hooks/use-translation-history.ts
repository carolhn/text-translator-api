import {
  clearHistory,
  deleteTranslation,
  getHistory,
  saveTranslation,
} from '@/lib/translation-history';
import type {
  NewTranslationHistoryEntry,
  TranslationHistoryEntry,
} from '@/types/translation-history';
import { useCallback, useEffect, useState } from 'react';

export function useTranslationHistory() {
  const [entries, setEntries] = useState<TranslationHistoryEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setEntries(await getHistory());
    } catch {
      setError('Could not load the history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getHistory()
      .then((history) => {
        if (active) setEntries(history);
      })
      .catch(() => {
        if (active) {
          setError('Could not load the history.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function add(input: NewTranslationHistoryEntry) {
    try {
      await saveTranslation(input);
      await refresh();
    } catch {
      setError('Could not save the translation.');
    }
  }

  async function remove(id: string) {
    try {
      await deleteTranslation(id);
      await refresh();
    } catch {
      setError('Could not delete the translation.');
    }
  }

  async function clear() {
    try {
      await clearHistory();
      await refresh();
    } catch {
      setError('Could not clear the history.');
    }
  }

  return {
    entries,
    loading,
    error,
    refresh,
    add,
    remove,
    clear,
  };
}
