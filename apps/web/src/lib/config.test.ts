import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('MAX_TEXT_LENGTH', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('uses the configured environment value', async () => {
    vi.stubEnv('VITE_MAX_TEXT_LENGTH', '2000');

    const { MAX_TEXT_LENGTH } = await import('./config');

    expect(MAX_TEXT_LENGTH).toBe(2000);
  });

  it('uses the default value when the environment variable is missing', async () => {
    vi.stubEnv('VITE_MAX_TEXT_LENGTH', undefined);

    const { MAX_TEXT_LENGTH } = await import('./config');

    expect(MAX_TEXT_LENGTH).toBe(1500);
  });

  it.each(['invalid', '', '0'])(
    'uses the default value for an invalid configuration: %s',
    async (value) => {
      vi.stubEnv('VITE_MAX_TEXT_LENGTH', value);

      const { MAX_TEXT_LENGTH } = await import('./config');

      expect(MAX_TEXT_LENGTH).toBe(1500);
    },
  );
});
