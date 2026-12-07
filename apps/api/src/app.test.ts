import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const WEB_ORIGIN = 'http://localhost:3001';

describe('CORS', () => {
  let app: Express;

  beforeAll(async () => {
    vi.stubEnv('DEEPL_API_KEY', 'test-key-0123456789');
    vi.stubEnv('WEB_ORIGINS', WEB_ORIGIN);
    const { createApp } = await import('./app');
    app = createApp();
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('answers the preflight for POST /translate', async () => {
    const res = await request(app)
      .options('/translate')
      .set('Origin', WEB_ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(WEB_ORIGIN);
    expect(res.headers['access-control-allow-methods']).toContain('POST');
    expect(res.headers['access-control-allow-headers']).toMatch(/content-type/i);
  });

  it('adds the allow-origin header to regular responses', async () => {
    const res = await request(app).get('/missing').set('Origin', WEB_ORIGIN);

    expect(res.status).toBe(404);
    expect(res.headers['access-control-allow-origin']).toBe(WEB_ORIGIN);
  });

  it('does not allow other origins', async () => {
    const res = await request(app).get('/missing').set('Origin', 'http://evil.example');

    expect(res.headers['access-control-allow-origin']).not.toBe('http://evil.example');
  });
});
