import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { translateWithDeepLMock, getLanguagesMock, getUsageMock } = vi.hoisted(() => ({
  translateWithDeepLMock: vi.fn(),
  getLanguagesMock: vi.fn(),
  getUsageMock: vi.fn(),
}));

vi.mock('../services/translation', () => ({
  translateWithDeepL: translateWithDeepLMock,
}));

vi.mock('../services/languages', () => ({
  getLanguages: getLanguagesMock,
}));

vi.mock('../services/usage', () => ({
  getUsage: getUsageMock,
}));

describe('API rate limiting', () => {
  let app: Express;

  beforeAll(async () => {
    vi.stubEnv('RATE_LIMIT_MAX', '1');
    vi.stubEnv('READ_RATE_LIMIT_MAX', '1');

    vi.resetModules();

    const { createApp } = await import('../app');
    app = createApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();

    translateWithDeepLMock.mockResolvedValue({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });

    getLanguagesMock.mockResolvedValue({
      source: [],
      target: [],
    });

    getUsageMock.mockResolvedValue({
      usedCharacters: 10,
      limitCharacters: 100,
      remainingCharacters: 90,
    });
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('rejects requests after the configured limit is reached', async () => {
    const payload = { text: 'Olá', targetLang: 'EN' };

    const firstResponse = await request(app).post('/translate').send(payload);
    const limitedResponse = await request(app).post('/translate').send(payload);

    expect(firstResponse.status).toBe(200);
    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.body).toEqual({
      code: 'RATE_LIMITED',
      message: 'Too many requests, please try again later',
    });
    expect(translateWithDeepLMock).toHaveBeenCalledTimes(1);
  });

  it('rate limits requests to the languages endpoint', async () => {
    const first = await request(app).get('/languages');
    const second = await request(app).get('/languages');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.code).toBe('RATE_LIMITED');
    expect(second.headers['retry-after']).toBeDefined();
    expect(getLanguagesMock).toHaveBeenCalledTimes(1);
  });

  it('rate limits requests to the usage endpoint independently', async () => {
    const first = await request(app).get('/usage');
    const second = await request(app).get('/usage');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.code).toBe('RATE_LIMITED');
    expect(second.headers['retry-after']).toBeDefined();
    expect(getUsageMock).toHaveBeenCalledTimes(1);
  });
});
