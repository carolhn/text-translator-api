import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL, ApiRequestError, NetworkError, getLanguages, getUsage, translate } from './api';

const fetchMock = vi.fn<typeof fetch>();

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
  vi.restoreAllMocks();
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

describe('getLanguages', () => {
  it('fetches available source and target languages', async () => {
    const languages = {
      source: [{ code: 'PT', name: 'Portuguese' }],
      target: [{ code: 'EN', name: 'English' }],
    };

    fetchMock.mockResolvedValue(jsonResponse(languages));

    await expect(getLanguages()).resolves.toEqual(languages);

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/languages`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
      signal: expect.any(AbortSignal),
    });
  });
});

describe('API error responses', () => {
  it('handles JSON errors without the expected fields', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: 'Unavailable' }), {
        status: 503,
        statusText: 'Service Unavailable',
      }),
    );

    await expect(getUsage()).rejects.toMatchObject({
      name: 'ApiRequestError',
      status: 503,
      code: 'UNKNOWN_ERROR',
      message: 'Service Unavailable',
    });
  });

  it('uses a generic message when statusText is empty', async () => {
    fetchMock.mockResolvedValue(
      new Response('Invalid response', {
        status: 500,
        statusText: '',
      }),
    );

    await expect(getUsage()).rejects.toMatchObject({
      status: 500,
      code: 'UNKNOWN_ERROR',
      message: 'Request failed',
    });
  });
});

describe('request cancellation and timeout', () => {
  it('preserves cancellation errors triggered by the caller', async () => {
    const controller = new AbortController();

    const abortError = new DOMException('Request cancelled', 'AbortError');

    controller.abort(abortError);

    fetchMock.mockRejectedValue(abortError);

    await expect(getUsage({ signal: controller.signal })).rejects.toBe(abortError);

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/usage`,
      expect.objectContaining({
        signal: expect.objectContaining({
          aborted: true,
        }),
      }),
    );
  });

  it('combines the caller signal with the timeout signal', async () => {
    const controller = new AbortController();

    fetchMock.mockResolvedValue(
      jsonResponse({
        usedCharacters: 10,
        limitCharacters: 100,
        remainingCharacters: 90,
      }),
    );

    await getUsage({ signal: controller.signal });

    const requestSignal = fetchMock.mock.calls[0]?.[1]?.signal;

    expect(requestSignal).toBeInstanceOf(AbortSignal);
    expect(requestSignal?.aborted).toBe(false);

    controller.abort();

    expect(requestSignal?.aborted).toBe(true);
  });

  it('uses the default timeout of 15 seconds', async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');

    fetchMock.mockResolvedValue(
      jsonResponse({
        usedCharacters: 10,
        limitCharacters: 100,
        remainingCharacters: 90,
      }),
    );

    await getUsage();

    expect(timeoutSpy).toHaveBeenCalledWith(15_000);
  });

  it('supports a custom request timeout', async () => {
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');

    fetchMock.mockResolvedValue(
      jsonResponse({
        usedCharacters: 10,
        limitCharacters: 100,
        remainingCharacters: 90,
      }),
    );

    await getUsage({ timeoutMs: 5000 });

    expect(timeoutSpy).toHaveBeenCalledWith(5000);
  });
});

describe('API URL configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('uses the default API URL when no environment value is provided', async () => {
    vi.stubEnv('VITE_API_URL', undefined);
    vi.resetModules();

    const { API_URL } = await import('./api');

    expect(API_URL).toBe('http://localhost:3333');
  });

  it('removes trailing slashes from the configured API URL', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com///');
    vi.resetModules();

    const { API_URL } = await import('./api');

    expect(API_URL).toBe('https://api.example.com');
  });
});
