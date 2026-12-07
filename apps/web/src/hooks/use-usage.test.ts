// @vitest-environment jsdom

import { getUsage, NetworkError } from '@/lib/api';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { UsageResponse } from '@translator/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUsage } from './use-usage';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();

  return {
    ...actual,
    getUsage: vi.fn(),
  };
});

const getUsageMock = vi.mocked(getUsage);

const usage: UsageResponse = {
  usedCharacters: 100,
  limitCharacters: 500000,
  remainingCharacters: 499900,
};

const updatedUsage: UsageResponse = {
  usedCharacters: 200,
  limitCharacters: 500000,
  remainingCharacters: 499800,
};

beforeEach(() => {
  getUsageMock.mockReset();
});

describe('useUsage', () => {
  it('starts in the loading state when online', () => {
    getUsageMock.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useUsage(true));

    expect(result.current.state).toEqual({
      status: 'loading',
    });
  });

  it('loads the current usage successfully', async () => {
    getUsageMock.mockResolvedValue(usage);

    const { result } = renderHook(() => useUsage(true));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: usage,
      });
    });
  });

  it('returns the offline state without requesting usage', () => {
    const { result } = renderHook(() => useUsage(false));

    expect(result.current.state).toEqual({
      status: 'offline',
    });

    expect(getUsageMock).not.toHaveBeenCalled();
  });

  it('does not refresh usage while offline', () => {
    const { result } = renderHook(() => useUsage(false));

    act(() => {
      result.current.refresh();
    });

    expect(getUsageMock).not.toHaveBeenCalled();

    expect(result.current.state).toEqual({
      status: 'offline',
    });
  });

  it('handles unexpected API errors', async () => {
    getUsageMock.mockRejectedValue(new Error('Unexpected error'));

    const { result } = renderHook(() => useUsage(true));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Não foi possível consultar o uso da cota. Tente novamente.',
      });
    });
  });

  it('handles network errors', async () => {
    getUsageMock.mockRejectedValue(new NetworkError('network'));

    const { result } = renderHook(() => useUsage(true));

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'error',
        message: 'Não foi possível falar com o servidor. Verifique sua conexão.',
      });
    });
  });

  it('refreshes usage with updated data', async () => {
    getUsageMock.mockResolvedValueOnce(usage).mockResolvedValueOnce(updatedUsage);

    const { result } = renderHook(() => useUsage(true));

    await waitFor(() => {
      expect(result.current.state.status).toBe('ready');
    });

    act(() => {
      result.current.refresh();
    });

    expect(result.current.state.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: updatedUsage,
      });
    });

    expect(getUsageMock).toHaveBeenCalledTimes(2);
  });

  it('recovers from an error after refreshing', async () => {
    getUsageMock.mockRejectedValueOnce(new Error('Request failed')).mockResolvedValueOnce(usage);

    const { result } = renderHook(() => useUsage(true));

    await waitFor(() => {
      expect(result.current.state.status).toBe('error');
    });

    act(() => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: usage,
      });
    });
  });

  it('loads usage when the connection is restored', async () => {
    getUsageMock.mockResolvedValue(usage);

    const { result, rerender } = renderHook(({ isOnline }) => useUsage(isOnline), {
      initialProps: { isOnline: false },
    });

    expect(result.current.state.status).toBe('offline');

    rerender({ isOnline: true });

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: usage,
      });
    });
  });

  it('aborts the pending request when going offline', () => {
    getUsageMock.mockReturnValue(new Promise(() => {}));

    const { result, rerender } = renderHook(({ isOnline }) => useUsage(isOnline), {
      initialProps: { isOnline: true },
    });

    const signal = getUsageMock.mock.calls[0]?.[0]?.signal;

    expect(signal?.aborted).toBe(false);

    rerender({ isOnline: false });

    expect(signal?.aborted).toBe(true);
    expect(result.current.state.status).toBe('offline');
  });

  it('aborts the pending request when unmounted', () => {
    getUsageMock.mockReturnValue(new Promise(() => {}));

    const { unmount } = renderHook(() => useUsage(true));

    const signal = getUsageMock.mock.calls[0]?.[0]?.signal;

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('ignores a response from an aborted request', async () => {
    let resolveRequest!: (value: UsageResponse) => void;

    getUsageMock
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
      )
      .mockResolvedValueOnce(updatedUsage);

    const { result } = renderHook(() => useUsage(true));

    act(() => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: updatedUsage,
      });
    });

    await act(async () => {
      resolveRequest(usage);
    });

    expect(result.current.state).toEqual({
      status: 'ready',
      data: updatedUsage,
    });
  });

  it('ignores an error from an aborted request', async () => {
    let rejectRequest!: (reason: unknown) => void;

    getUsageMock
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          rejectRequest = reject;
        }),
      )
      .mockResolvedValueOnce(updatedUsage);

    const { result } = renderHook(() => useUsage(true));

    act(() => {
      result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.state).toEqual({
        status: 'ready',
        data: updatedUsage,
      });
    });

    await act(async () => {
      rejectRequest(new Error('Aborted request'));
    });

    expect(result.current.state).toEqual({
      status: 'ready',
      data: updatedUsage,
    });
  });
});
