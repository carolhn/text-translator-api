// @vitest-environment jsdom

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

import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTranslationHistory } from './use-translation-history';

vi.mock('@/lib/translation-history', () => ({
  getHistory: vi.fn(),
  saveTranslation: vi.fn(),
  deleteTranslation: vi.fn(),
  clearHistory: vi.fn(),
}));

const getHistoryMock = vi.mocked(getHistory);
const saveTranslationMock = vi.mocked(saveTranslation);
const deleteTranslationMock = vi.mocked(deleteTranslation);
const clearHistoryMock = vi.mocked(clearHistory);

const input: NewTranslationHistoryEntry = {
  text: 'Olá',
  translatedText: 'Hello',
  sourceLang: 'PT',
  detectedSourceLang: 'PT',
  targetLang: 'EN',
};

const entry: TranslationHistoryEntry = {
  ...input,
  id: 'translation-1',
  createdAt: 1700000000000,
};

beforeEach(() => {
  vi.resetAllMocks();

  getHistoryMock.mockResolvedValue([]);
  saveTranslationMock.mockResolvedValue(entry);
  deleteTranslationMock.mockResolvedValue(undefined);
  clearHistoryMock.mockResolvedValue(undefined);
});

async function renderLoadedHistory() {
  const hook = renderHook(() => useTranslationHistory());

  await waitFor(() => {
    expect(hook.result.current.loading).toBe(false);
  });

  return hook;
}

describe('useTranslationHistory', () => {
  it('starts with an empty history in the loading state', () => {
    getHistoryMock.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useTranslationHistory());

    expect(result.current.entries).toEqual([]);
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('loads existing translations', async () => {
    getHistoryMock.mockResolvedValue([entry]);

    const { result } = await renderLoadedHistory();

    expect(result.current.entries).toEqual([entry]);
    expect(result.current.error).toBeNull();
  });

  it('handles errors while loading history', async () => {
    getHistoryMock.mockRejectedValue(new Error('Database error'));

    const { result } = await renderLoadedHistory();

    expect(result.current.error).toBe('Não foi possível carregar o histórico.');
  });

  it('refreshes the history', async () => {
    const { result } = await renderLoadedHistory();

    getHistoryMock.mockResolvedValue([entry]);

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.entries).toEqual([entry]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('clears a previous error after a successful refresh', async () => {
    getHistoryMock
      .mockRejectedValueOnce(new Error('Database error'))
      .mockResolvedValueOnce([entry]);

    const { result } = await renderLoadedHistory();

    expect(result.current.error).not.toBeNull();

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.entries).toEqual([entry]);
  });

  it('handles errors during refresh', async () => {
    const { result } = await renderLoadedHistory();

    getHistoryMock.mockRejectedValue(new Error('Database error'));

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.error).toBe('Não foi possível carregar o histórico.');

    expect(result.current.loading).toBe(false);
  });

  it('adds a translation and refreshes the history', async () => {
    const { result } = await renderLoadedHistory();

    getHistoryMock.mockResolvedValue([entry]);

    await act(async () => {
      await result.current.add(input);
    });

    expect(saveTranslationMock).toHaveBeenCalledWith(input);
    expect(getHistoryMock).toHaveBeenCalledTimes(2);
    expect(result.current.entries).toEqual([entry]);
  });

  it('handles errors when saving a translation', async () => {
    const { result } = await renderLoadedHistory();

    saveTranslationMock.mockRejectedValue(new Error('Database error'));

    await act(async () => {
      await result.current.add(input);
    });

    expect(result.current.error).toBe('Não foi possível salvar a tradução.');

    expect(getHistoryMock).toHaveBeenCalledTimes(1);
  });

  it('removes a translation and refreshes the history', async () => {
    getHistoryMock.mockResolvedValue([entry]);

    const { result } = await renderLoadedHistory();

    getHistoryMock.mockResolvedValue([]);

    await act(async () => {
      await result.current.remove(entry.id);
    });

    expect(deleteTranslationMock).toHaveBeenCalledWith(entry.id);
    expect(result.current.entries).toEqual([]);
    expect(getHistoryMock).toHaveBeenCalledTimes(2);
  });

  it('handles errors when removing a translation', async () => {
    getHistoryMock.mockResolvedValue([entry]);

    const { result } = await renderLoadedHistory();

    deleteTranslationMock.mockRejectedValue(new Error('Database error'));

    await act(async () => {
      await result.current.remove(entry.id);
    });

    expect(result.current.error).toBe('Não foi possível excluir a tradução.');

    expect(result.current.entries).toEqual([entry]);
  });

  it('clears all translations and refreshes the history', async () => {
    getHistoryMock.mockResolvedValue([entry]);

    const { result } = await renderLoadedHistory();

    getHistoryMock.mockResolvedValue([]);

    await act(async () => {
      await result.current.clear();
    });

    expect(clearHistoryMock).toHaveBeenCalledTimes(1);
    expect(result.current.entries).toEqual([]);
    expect(getHistoryMock).toHaveBeenCalledTimes(2);
  });

  it('handles errors when clearing the history', async () => {
    getHistoryMock.mockResolvedValue([entry]);

    const { result } = await renderLoadedHistory();

    clearHistoryMock.mockRejectedValue(new Error('Database error'));

    await act(async () => {
      await result.current.clear();
    });

    expect(result.current.error).toBe('Não foi possível limpar o histórico.');

    expect(result.current.entries).toEqual([entry]);
  });

  it('ignores initial history results after unmounting', async () => {
    let resolveRequest!: (value: TranslationHistoryEntry[]) => void;

    getHistoryMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    const { result, unmount } = renderHook(() => useTranslationHistory());

    unmount();

    await act(async () => {
      resolveRequest([entry]);
    });

    expect(result.current.entries).toEqual([]);
  });

  it('ignores initial history errors after unmounting', async () => {
    let rejectRequest!: (reason: unknown) => void;

    getHistoryMock.mockReturnValue(
      new Promise((_, reject) => {
        rejectRequest = reject;
      }),
    );

    const { result, unmount } = renderHook(() => useTranslationHistory());

    unmount();

    await act(async () => {
      rejectRequest(new Error('Database error'));
    });

    expect(result.current.error).toBeNull();
  });
});
