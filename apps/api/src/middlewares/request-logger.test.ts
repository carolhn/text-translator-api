import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requestLogger } from './request-logger';

describe('request logger', () => {
  function createTestApp() {
    const app = express();

    app.use(requestLogger);
    app.use(express.json());

    app.post('/translate', (_req, res) => {
      res.status(200).json({ success: true });
    });

    app.get('/languages', (_req, res) => {
      res.locals.errorCode = 'RATE_LIMITED';
      res.status(429).json({ code: 'RATE_LIMITED' });
    });

    app.get('/quota', (_req, res) => {
      res.locals.errorCode = 'QUOTA_EXCEEDED';
      res.status(503).json({ code: 'QUOTA_EXCEEDED' });
    });

    app.use((_req, res) => {
      res.sendStatus(404);
    });

    return app;
  }

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function getLastLog() {
    const calls = vi.mocked(console.log).mock.calls;

    return JSON.parse(String(calls.at(-1)?.[0]));
  }

  it('logs successful requests with structured metadata', async () => {
    const app = createTestApp();

    const response = await request(app).post('/translate').send({ text: 'Hello' });

    expect(response.status).toBe(200);

    expect(getLastLog()).toEqual({
      timestamp: expect.any(String),
      level: 'info',
      event: 'request.completed',
      requestId: response.headers['x-request-id'],
      method: 'POST',
      route: '/translate',
      statusCode: 200,
      durationMs: expect.any(Number),
    });

    expect(getLastLog().durationMs).toBeGreaterThanOrEqual(0);
  });

  it('generates a unique request ID for each request', async () => {
    const app = createTestApp();

    const first = await request(app).post('/translate');
    const second = await request(app).post('/translate');

    expect(first.headers['x-request-id']).toBeDefined();
    expect(second.headers['x-request-id']).toBeDefined();

    expect(first.headers['x-request-id']).not.toBe(second.headers['x-request-id']);
  });

  it('does not trust client-supplied request IDs', async () => {
    const app = createTestApp();

    const response = await request(app)
      .post('/translate')
      .set('X-Request-ID', 'untrusted-request-id');

    expect(response.headers['x-request-id']).not.toBe('untrusted-request-id');
  });

  it('logs client errors at the warning level', async () => {
    const app = createTestApp();

    await request(app).get('/languages');

    expect(getLastLog()).toMatchObject({
      level: 'warn',
      route: '/languages',
      statusCode: 429,
    });
  });

  it('logs provider quota errors with their known code', async () => {
    const app = createTestApp();

    await request(app).get('/quota');

    expect(getLastLog()).toMatchObject({
      level: 'error',
      route: 'unknown',
      statusCode: 503,
      errorCode: 'QUOTA_EXCEEDED',
    });
  });

  it('does not expose sensitive request data', async () => {
    const app = createTestApp();

    await request(app)
      .post('/translate?token=private-query-token')
      .set('Authorization', 'Bearer private-api-key')
      .set('Cookie', 'session=private-session')
      .send({ text: 'confidential translation text' });

    const logs = JSON.stringify(vi.mocked(console.log).mock.calls);

    expect(logs).not.toContain('private-query-token');
    expect(logs).not.toContain('private-api-key');
    expect(logs).not.toContain('private-session');
    expect(logs).not.toContain('confidential translation text');
  });

  it('does not expose arbitrary request paths', async () => {
    const app = createTestApp();

    await request(app).get('/private-information');

    expect(getLastLog()).toMatchObject({
      route: 'unknown',
      statusCode: 404,
      level: 'warn',
    });
    expect(JSON.stringify(getLastLog())).not.toContain('private-information');
  });

  it('sanitizes unknown error codes', async () => {
    const app = express();

    app.use(requestLogger);

    app.get('/languages', (_req, res) => {
      res.locals.errorCode = 'confidential-information';

      res.sendStatus(500);
    });

    await request(app).get('/languages');

    expect(getLastLog()).toMatchObject({
      level: 'error',
      statusCode: 500,
      errorCode: 'UNCLASSIFIED_ERROR',
    });
    expect(JSON.stringify(getLastLog())).not.toContain('confidential-information');
  });
});
