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
  'DAILY_CHARACTER_BUDGET',
  'READ_RATE_LIMIT_MAX',
  'MAX_REQUEST_BODY_BYTES',
  'TRUST_PROXY_CIDRS',
  'API_DOCS_ENABLED',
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
      DAILY_CHARACTER_BUDGET: 10_000,
      READ_RATE_LIMIT_MAX: 60,
      MAX_REQUEST_BODY_BYTES: 16_384,
      TRUST_PROXY_CIDRS: [],
      API_DOCS_ENABLED: false,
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

  it('accepts explicitly configured proxy addresses and subnets', async () => {
    vi.resetModules();

    vi.stubEnv('DEEPL_API_KEY', 'valid-test-key');
    vi.stubEnv('TRUST_PROXY_CIDRS', '127.0.0.1, 10.0.0.0/24, ::1');

    const { env } = await import('./env');

    expect(env.TRUST_PROXY_CIDRS).toEqual(['127.0.0.1', '10.0.0.0/24', '::1']);
  });

  it.each([
    ['true', true],
    ['false', false],
  ] as const)('parses API_DOCS_ENABLED=%s correctly', async (value, expected) => {
    vi.resetModules();
    vi.stubEnv('DEEPL_API_KEY', 'valid-test-key');
    vi.stubEnv('API_DOCS_ENABLED', value);

    const { env } = await import('./env');

    expect(env.API_DOCS_ENABLED).toBe(expected);
  });
});
