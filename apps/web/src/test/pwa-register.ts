import { vi } from 'vitest';

export function useRegisterSW() {
  return {
    needRefresh: { value: false },
    offlineReady: { value: false },
    updateServiceWorker: vi.fn(),
  };
}
