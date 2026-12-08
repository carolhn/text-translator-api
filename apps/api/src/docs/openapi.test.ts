import SwaggerParser from '@apidevtools/swagger-parser';
import { describe, expect, it } from 'vitest';
import { env } from '../config/env';
import { openApiDocument } from './openapi';

describe('OpenAPI specification', () => {
  it('conforms to the OpenAPI schema', async () => {
    await expect(SwaggerParser.validate(structuredClone(openApiDocument))).resolves.toBeDefined();
  });

  it('documents all supported API endpoints', () => {
    expect(Object.keys(openApiDocument.paths).sort()).toEqual([
      '/languages',
      '/translate',
      '/usage',
    ]);
  });

  it('documents the supported HTTP methods', () => {
    expect(openApiDocument.paths['/translate'].post).toBeDefined();
    expect(openApiDocument.paths['/languages'].get).toBeDefined();
    expect(openApiDocument.paths['/usage'].get).toBeDefined();
  });

  it('does not expose provider credentials', () => {
    const document = JSON.stringify(openApiDocument);

    expect(document).not.toContain(env.DEEPL_API_KEY);
    expect(document).not.toContain('DEEPL_API_KEY');
  });
});
