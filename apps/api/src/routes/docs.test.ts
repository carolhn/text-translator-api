import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function createTestApp(enabled: boolean) {
  vi.resetModules();
  vi.stubEnv('API_DOCS_ENABLED', String(enabled));

  const { createApp } = await import('../app');

  return createApp();
}

describe('API documentation routes', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('serves the OpenAPI specification when enabled', async () => {
    const app = await createTestApp(true);

    const response = await request(app).get('/openapi.json');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');

    const { openApiDocument } = await import('../docs/openapi');
    expect(response.body).toEqual(openApiDocument);
  });

  it('serves Swagger UI when enabled', async () => {
    const app = await createTestApp(true);

    const response = await request(app).get('/docs/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('Text Translator API');
  });

  it.each(['/docs/', '/openapi.json'])(
    'returns 404 for %s when documentation is disabled',
    async (path) => {
      const app = await createTestApp(false);

      const response = await request(app).get(path);

      expect(response.status).toBe(404);
      expect(response.body.code).toBe('NOT_FOUND');
    },
  );
});
