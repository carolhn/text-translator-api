// @vitest-environment jsdom

import { getLanguages, NetworkError } from '@/lib/api';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { LanguagesResponse } from '@translator/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLanguages } from './use-languages';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();

  return {
    ...actual,
    getLanguages: vi.fn(),
  };
});

const getLanguagesMock = vi.mocked(getLanguages);

const languages: LanguagesResponse = {
  source: [
    { code: 'PT', name: 'Portuguese' },
    { code: 'EN', name: 'English' },
  ],
  target: [
    { code: 'EN', name: 'English' },
    { code: 'DE', name: 'German' },
  ],
};

const readyState = {
  status: 'ready',
  source: [
    { code: 'EN', label: 'Inglês' },
    { code: 'PT', label: 'Português' },
  ],
  target: [
    { code: 'DE', label: 'Alemão' },
    { code: 'EN', label: 'Inglês' },
  ],
};

beforeEach(() => {
  getLanguagesMock.mockReset();
});

describe('useLanguages', () => {
  it('starts in the loading state', () => {
    getLanguagesMock.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useLanguages(true));

    expect(result.current.state).toEqual({
      status: 'loading',
    });
  });

  it('loads and localizes available languages', async () => {
    getLanguagesMock.mockResolvedValue(languages);

    const { result } = renderHook(() => useLanguages(true));

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });
  });

  it('handles network errors while online', async () => {
    getLanguagesMock.mockRejectedValue(new NetworkError('network'));

    const { result } = renderHook(() => useLanguages(true));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Não foi possível falar com o servidor. Verifique sua conexão.',
      });
    });
  });

  it('loads available languages while offline', async () => {
    getLanguagesMock.mockResolvedValue(languages);

    const { result } = renderHook(() => useLanguages(false));

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });

    expect(getLanguagesMock).toHaveBeenCalledTimes(1);
  });

  it('returns the offline state when languages are unavailable', async () => {
    getLanguagesMock.mockRejectedValue(new NetworkError('network'));

    const { result } = renderHook(() => useLanguages(false));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'offline',
      });
    });
  });

  it('preserves previously loaded languages when going offline', async () => {
    getLanguagesMock
      .mockResolvedValueOnce(languages)
      .mockRejectedValueOnce(new NetworkError('network'));

    const { result, rerender } = renderHook(({ isOnline }) => useLanguages(isOnline), {
      initialProps: { isOnline: true },
    });

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });

    await act(async () => {
      rerender({ isOnline: false });
    });

    expect(getLanguagesMock).toHaveBeenCalledTimes(2);
    expect(result.current.state).toEqual(readyState);
  });

  it('loads languages when the connection is restored', async () => {
    getLanguagesMock
      .mockRejectedValueOnce(new NetworkError('network'))
      .mockResolvedValueOnce(languages);

    const { result, rerender } = renderHook(({ isOnline }) => useLanguages(isOnline), {
      initialProps: { isOnline: false },
    });

    await waitFor(() => {
      expect(result.current.state.status).toBe('offline');
    });

    rerender({ isOnline: true });

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });
  });

  it('recovers from an error after retrying', async () => {
    getLanguagesMock
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValueOnce(languages);

    const { result } = renderHook(() => useLanguages(true));

    await waitFor(() => {
      expect(result.current.state.status).toBe('error');
    });

    act(() => {
      result.current.retry();
    });

    expect(result.current.state.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });

    expect(getLanguagesMock).toHaveBeenCalledTimes(2);
  });

  it('aborts the pending request when unmounted', () => {
    getLanguagesMock.mockReturnValue(new Promise(() => {}));

    const { unmount } = renderHook(() => useLanguages(true));

    const signal = getLanguagesMock.mock.calls[0]?.[0]?.signal;

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('ignores responses from aborted requests', async () => {
    let resolveRequest!: (value: LanguagesResponse) => void;

    getLanguagesMock
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
      )
      .mockResolvedValueOnce(languages);

    const { result } = renderHook(() => useLanguages(true));

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });

    await act(async () => {
      resolveRequest({
        source: [],
        target: [],
      });
    });

    expect(result.current.state).toEqual(readyState);
  });

  it('ignores errors from aborted requests', async () => {
    let rejectRequest!: (reason: unknown) => void;

    getLanguagesMock
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectRequest = reject;
        }),
      )
      .mockResolvedValueOnce(languages);

    const { result } = renderHook(() => useLanguages(true));

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.state).toEqual(readyState);
    });

    await act(async () => {
      rejectRequest(new Error('Aborted request'));
    });

    expect(result.current.state).toEqual(readyState);
  });
});
