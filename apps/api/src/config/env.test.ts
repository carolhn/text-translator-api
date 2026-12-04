import { afterEach, describe, expect, it, vi } from 'vitest';

const optionalEnvNames = [
  'PORT',
  'WEB_ORIGINS',
  'DEEPL_API_URL',
  'MAX_TEXT_LENGTH',
  'RATE_LIMIT_WINDOW_MS',
  'RATE_LIMIT_MAX',
  'TRANSLATION_CACHE_TTL_MS',
  'TRANSLATION_CACHE_MAX_ENTRIES',
] as const;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('environment configuration', () => {
  it('uses defaults and normalizes allowed web origins', async () => {
    vi.resetModules();
    for (const name of optionalEnvNames) vi.stubEnv(name, undefined);
    vi.stubEnv('DEEPL_API_KEY', 'valid-test-key');

    const { env } = await import('./env');

    expect(env).toMatchObject({
      PORT: 3333,
      WEB_ORIGINS: ['http://localhost:3001'],
      DEEPL_API_URL: 'https://api-free.deepl.com',
      MAX_TEXT_LENGTH: 1500,
      RATE_LIMIT_WINDOW_MS: 60_000,
      RATE_LIMIT_MAX: 20,
      TRANSLATION_CACHE_TTL_MS: 3_600_000,
      TRANSLATION_CACHE_MAX_ENTRIES: 500,
    });
  });

  it('normalizes and deduplicates configured web origins', async () => {
    vi.resetModules();
    vi.stubEnv('DEEPL_API_KEY', 'valid-test-key');
    vi.stubEnv('WEB_ORIGINS', 'https://example.com/path, https://example.com/another');

    const { env } = await import('./env');

    expect(env.WEB_ORIGINS).toEqual(['https://example.com']);
  });

  it('logs invalid environment values and exits', async () => {
    vi.resetModules();
    vi.stubEnv('DEEPL_API_KEY', 'short');
    const error = new Error('process exit');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(() => {
      throw error;
    });

    await expect(import('./env')).rejects.toBe(error);

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('Invalid environment variables:'),
    );
  });
});
