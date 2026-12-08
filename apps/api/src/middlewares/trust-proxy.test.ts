import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/usage', () => ({
  getUsage: vi.fn().mockResolvedValue({
    usedCharacters: 10,
    limitCharacters: 100,
    remainingCharacters: 90,
  }),
}));

describe('trusted proxies', () => {
  beforeEach(() => {
    vi.resetModules();

    vi.stubEnv('READ_RATE_LIMIT_MAX', '1');
    vi.stubEnv('TRUST_PROXY_CIDRS', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('does not trust proxies by default', async () => {
    const { createApp } = await import('../app');

    const app = createApp();

    expect(app.get('trust proxy')).toBe(false);
  });

  it('prevents bypassing rate limits with spoofed forwarded headers', async () => {
    const { createApp } = await import('../app');

    const app = createApp();

    const first = await request(app).get('/usage');

    const second = await request(app).get('/usage').set('X-Forwarded-For', '203.0.113.10');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.code).toBe('RATE_LIMITED');
  });

  it('identifies different clients behind an explicitly trusted proxy', async () => {
    vi.stubEnv('TRUST_PROXY_CIDRS', '127.0.0.1,::1');

    const { createApp } = await import('../app');

    const app = createApp();

    const first = await request(app).get('/usage').set('X-Forwarded-For', '203.0.113.10');

    const second = await request(app).get('/usage').set('X-Forwarded-For', '203.0.113.20');

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
  });

  it('ignores spoofed addresses beyond the first untrusted hop', async () => {
    vi.stubEnv('TRUST_PROXY_CIDRS', '127.0.0.1,::1');

    const { createApp } = await import('../app');

    const app = createApp();

    const first = await request(app)
      .get('/usage')
      .set('X-Forwarded-For', '198.51.100.10, 203.0.113.10');

    const second = await request(app)
      .get('/usage')
      .set('X-Forwarded-For', '198.51.100.20, 203.0.113.10');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.code).toBe('RATE_LIMITED');
  });
});
