import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { translateWithDeepLMock } = vi.hoisted(() => ({
  translateWithDeepLMock: vi.fn(),
}));

vi.mock('../services/translation', () => ({
  translateWithDeepL: translateWithDeepLMock,
}));

describe('translate rate limit', () => {
  let app: Express;

  beforeAll(async () => {
    vi.stubEnv('RATE_LIMIT_MAX', '1');
    vi.resetModules();
    const { createApp } = await import('../app');
    app = createApp();
  });

  beforeEach(() => {
    translateWithDeepLMock.mockResolvedValue({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });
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
});
