// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOnlineStatus } from './use-online-status';

function mockOnlineStatus(isOnline: boolean) {
  return vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(isOnline);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useOnlineStatus', () => {
  it('returns true when the browser is online', () => {
    mockOnlineStatus(true);

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('returns false when the browser is offline', () => {
    mockOnlineStatus(false);

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(false);
  });

  it('updates the status when the connection is lost', () => {
    const onlineSpy = mockOnlineStatus(true);

    const { result } = renderHook(() => useOnlineStatus());

    act(() => {
      onlineSpy.mockReturnValue(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(result.current).toBe(false);
  });

  it('updates the status when the connection is restored', () => {
    const onlineSpy = mockOnlineStatus(false);

    const { result } = renderHook(() => useOnlineStatus());

    act(() => {
      onlineSpy.mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
    });

    expect(result.current).toBe(true);
  });

  it('removes event listeners when unmounted', () => {
    mockOnlineStatus(true);

    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = renderHook(() => useOnlineStatus());

    const onlineListener = addSpy.mock.calls.find(([event]) => event === 'online')?.[1];

    const offlineListener = addSpy.mock.calls.find(([event]) => event === 'offline')?.[1];

    expect(onlineListener).toBeDefined();
    expect(offlineListener).toBeDefined();

    unmount();

    expect(removeSpy).toHaveBeenCalledWith('online', onlineListener);

    expect(removeSpy).toHaveBeenCalledWith('offline', offlineListener);
  });

  it('returns true during server-side rendering', () => {
    mockOnlineStatus(false);

    function OnlineStatus() {
      const isOnline = useOnlineStatus();

      return createElement('span', null, String(isOnline));
    }

    const html = renderToString(createElement(OnlineStatus));

    expect(html).toBe('<span>true</span>');
  });
});
