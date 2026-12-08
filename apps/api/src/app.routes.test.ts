import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppError } from './errors/app-error';

const { translateWithDeepLMock, getLanguagesMock, getUsageMock } = vi.hoisted(() => ({
  translateWithDeepLMock: vi.fn(),
  getLanguagesMock: vi.fn(),
  getUsageMock: vi.fn(),
}));

vi.mock('./services/translation', () => ({
  translateWithDeepL: translateWithDeepLMock,
}));

vi.mock('./services/languages', () => ({
  getLanguages: getLanguagesMock,
}));

vi.mock('./services/usage', () => ({
  getUsage: getUsageMock,
}));

describe('API routes', () => {
  let app: Express;

  beforeAll(async () => {
    const { createApp } = await import('./app');
    app = createApp();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('translates valid input after normalizing language codes', async () => {
    translateWithDeepLMock.mockResolvedValue({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });

    const response = await request(app).post('/translate').send({
      text: ' Olá ',
      targetLang: ' en ',
      sourceLang: ' pt ',
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });
    expect(translateWithDeepLMock).toHaveBeenCalledWith('Olá', 'EN', 'PT');
  });

  it('rejects invalid translation input', async () => {
    const response = await request(app).post('/translate').send({
      text: '   ',
      targetLang: 'E',
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('VALIDATION_ERROR');
    expect(translateWithDeepLMock).not.toHaveBeenCalled();
  });

  it('returns available languages', async () => {
    getLanguagesMock.mockResolvedValue({
      source: [{ code: 'PT', name: 'Portuguese' }],
      target: [{ code: 'EN', name: 'English' }],
    });

    const response = await request(app).get('/languages');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      source: [{ code: 'PT', name: 'Portuguese' }],
      target: [{ code: 'EN', name: 'English' }],
    });
  });

  it('returns usage data', async () => {
    getUsageMock.mockResolvedValue({
      usedCharacters: 20,
      limitCharacters: 100,
      remainingCharacters: 80,
    });

    const response = await request(app).get('/usage');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      usedCharacters: 20,
      limitCharacters: 100,
      remainingCharacters: 80,
    });
  });

  it('returns a not-found error for unknown routes', async () => {
    const response = await request(app).get('/unknown');

    expect(response.status).toBe(404);
    expect(response.body.code).toBe('NOT_FOUND');
  });

  it('returns a bad-request error for malformed JSON', async () => {
    const response = await request(app)
      .post('/translate')
      .set('Content-Type', 'application/json')
      .send('{"text":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'INVALID_JSON',
      message: 'Request body is not valid JSON',
    });
  });

  it('serializes application errors from route handlers', async () => {
    translateWithDeepLMock.mockRejectedValue(
      createAppError(429, 'TOO_MANY_REQUESTS', 'Try again shortly'),
    );

    const response = await request(app).post('/translate').send({
      text: 'Hello',
      targetLang: 'EN',
    });

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      code: 'TOO_MANY_REQUESTS',
      message: 'Try again shortly',
    });
  });

  it('returns and logs a sanitized error for unexpected route failures', async () => {
    const error = new Error('confidential error information');

    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});

    try {
      translateWithDeepLMock.mockRejectedValue(error);

      const response = await request(app).post('/translate').send({
        text: 'Hello',
        targetLang: 'EN',
      });

      expect(response.status).toBe(500);

      expect(response.body).toEqual({
        code: 'INTERNAL_ERROR',
        message: 'Unexpected error',
      });

      const log = JSON.parse(String(consoleLog.mock.calls.at(-1)?.[0]));

      expect(log).toMatchObject({
        level: 'error',
        statusCode: 500,
        errorCode: 'INTERNAL_ERROR',
        requestId: response.headers['x-request-id'],
      });

      expect(JSON.stringify(consoleLog.mock.calls)).not.toContain('confidential error information');
    } finally {
      consoleLog.mockRestore();
    }
  });

  it('rejects oversized request bodies without calling the translation service', async () => {
    const response = await request(app)
      .post('/translate')
      .send({
        text: 'a'.repeat(20_000),
        targetLang: 'EN',
      });
    expect(response.status).toBe(413);

    expect(response.body).toEqual({
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body exceeds the allowed size',
    });
    expect(translateWithDeepLMock).not.toHaveBeenCalled();
  });
});
