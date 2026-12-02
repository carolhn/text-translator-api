import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL, ApiRequestError, NetworkError, getUsage, translate } from './api';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('translate', () => {
  it('posts the payload as JSON and returns the typed response', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ translatedText: 'Hello', detectedSourceLang: 'PT' }),
    );

    const result = await translate({ text: 'Ola', targetLang: 'EN' });

    expect(result).toEqual({ translatedText: 'Hello', detectedSourceLang: 'PT' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_URL}/translate`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ text: 'Ola', targetLang: 'EN' }));
  });

  it('maps quota errors to ApiRequestError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ code: 'QUOTA_EXCEEDED', message: 'Monthly translation quota exceeded' }, 503),
    );

    const promise = translate({ text: 'Ola', targetLang: 'EN' });

    await expect(promise).rejects.toBeInstanceOf(ApiRequestError);
    await expect(promise).rejects.toMatchObject({ status: 503, code: 'QUOTA_EXCEEDED' });
  });

  it('maps rate limit errors to ApiRequestError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ code: 'RATE_LIMITED', message: 'Too many requests' }, 429),
    );

    await expect(translate({ text: 'Ola', targetLang: 'EN' })).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
    });
  });

  it('falls back to a generic error when the body is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

    await expect(translate({ text: 'Ola', targetLang: 'EN' })).rejects.toMatchObject({
      status: 502,
      code: 'UNKNOWN_ERROR',
    });
  });

  it('surfaces network failures as NetworkError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const promise = translate({ text: 'Ola', targetLang: 'EN' });

    await expect(promise).rejects.toBeInstanceOf(NetworkError);
    await expect(promise).rejects.toMatchObject({ reason: 'network' });
  });

  it('surfaces timeouts as NetworkError with reason timeout', async () => {
    fetchMock.mockRejectedValue(new DOMException('signal timed out', 'TimeoutError'));

    await expect(translate({ text: 'Ola', targetLang: 'EN' })).rejects.toMatchObject({
      name: 'NetworkError',
      reason: 'timeout',
    });
  });
});

describe('getUsage', () => {
  it('sends a GET without body', async () => {
    const usage = { usedCharacters: 10, limitCharacters: 500000, remainingCharacters: 499990 };
    fetchMock.mockResolvedValue(jsonResponse(usage));

    await expect(getUsage()).resolves.toEqual(usage);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_URL}/usage`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
  });
});
