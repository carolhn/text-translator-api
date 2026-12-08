import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env';
import { getLanguages, getUsage, translateText } from './deepl';

const fetchMock = vi.fn<typeof fetch>();

function mockJsonResponse(body: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    }),
  );
}

describe('DeepL provider', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('translateText', () => {
    const translationResponse = {
      translations: [
        {
          detected_source_language: 'PT',
          text: 'Hello',
        },
      ],
    };

    it('returns a successful translation with an explicit source language', async () => {
      mockJsonResponse(translationResponse);

      await expect(translateText('Ola', 'EN', 'PT')).resolves.toEqual(translationResponse);

      expect(fetchMock).toHaveBeenCalledTimes(1);

      expect(fetchMock).toHaveBeenCalledWith(`${env.DEEPL_API_URL}/v2/translate`, {
        method: 'POST',
        headers: {
          Authorization: `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: ['Ola'],
          target_lang: 'EN',
          source_lang: 'PT',
        }),
        signal: expect.any(AbortSignal),
      });
    });

    it('omits the source language when automatic detection is used', async () => {
      mockJsonResponse(translationResponse);

      await expect(translateText('Ola', 'EN')).resolves.toEqual(translationResponse);

      expect(fetchMock).toHaveBeenCalledWith(
        `${env.DEEPL_API_URL}/v2/translate`,
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            text: ['Ola'],
            target_lang: 'EN',
          }),
        }),
      );
    });
  });

  describe('getLanguages', () => {
    it.each(['source', 'target'] as const)('returns available %s languages', async (type) => {
      const languages = [
        { language: 'EN', name: 'English' },
        { language: 'PT', name: 'Portuguese' },
      ];

      mockJsonResponse(languages);

      await expect(getLanguages(type)).resolves.toEqual(languages);

      expect(fetchMock).toHaveBeenCalledTimes(1);

      expect(fetchMock).toHaveBeenCalledWith(`${env.DEEPL_API_URL}/v2/languages?type=${type}`, {
        headers: {
          Authorization: `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
        },
        signal: expect.any(AbortSignal),
      });
    });
  });

  describe('getUsage', () => {
    it('returns the current translation quota usage', async () => {
      const usage = {
        character_count: 320,
        character_limit: 500,
      };

      mockJsonResponse(usage);

      await expect(getUsage()).resolves.toEqual(usage);

      expect(fetchMock).toHaveBeenCalledTimes(1);

      expect(fetchMock).toHaveBeenCalledWith(`${env.DEEPL_API_URL}/v2/usage`, {
        headers: {
          Authorization: `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
        },
        signal: expect.any(AbortSignal),
      });
    });
  });

  describe('error handling', () => {
    it.each([
      {
        providerStatus: 400,
        expectedStatus: 502,
        code: 'PROVIDER_REJECTED_REQUEST',
        message: 'Request rejected by translation provider',
      },
      {
        providerStatus: 429,
        expectedStatus: 429,
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests, try again shortly',
      },
      {
        providerStatus: 456,
        expectedStatus: 503,
        code: 'QUOTA_EXCEEDED',
        message: 'Monthly translation quota exceeded',
      },
      {
        providerStatus: 403,
        expectedStatus: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Translation provider failed',
      },
      {
        providerStatus: 500,
        expectedStatus: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Translation provider failed',
      },
    ])(
      'maps provider HTTP $providerStatus to $code',
      async ({ providerStatus, expectedStatus, code, message }) => {
        mockJsonResponse({ message: 'Provider error' }, providerStatus);

        await expect(translateText('Ola', 'EN')).rejects.toMatchObject({
          name: 'AppError',
          status: expectedStatus,
          code,
          message,
        });
      },
    );

    it.each([
      {},
      { translations: [] },
      { translations: null },
      { translations: [{ text: 'Hello' }] },
      {
        translations: [
          {
            text: 123,
            detected_source_language: 'PT',
          },
        ],
      },
    ])('rejects invalid translation responses: %j', async (payload) => {
      mockJsonResponse(payload);

      await expect(translateText('Ola', 'EN')).rejects.toMatchObject({
        status: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Invalid response from provider',
      });
    });

    it.each([{}, null, [{ language: 'EN' }], [{ language: 123, name: 'English' }]])(
      'rejects invalid language responses: %j',
      async (payload) => {
        mockJsonResponse(payload);

        await expect(getLanguages('source')).rejects.toMatchObject({
          status: 502,
          code: 'TRANSLATION_UNAVAILABLE',
          message: 'Invalid response from provider',
        });
      },
    );

    it.each([
      {},
      { character_count: -1, character_limit: 500 },
      { character_count: '100', character_limit: 500 },
      { character_count: 100, character_limit: -500 },
      { character_count: 10.5, character_limit: 500 },
    ])('rejects invalid usage responses: %j', async (payload) => {
      mockJsonResponse(payload);

      await expect(getUsage()).rejects.toMatchObject({
        status: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Invalid response from provider',
      });
    });

    it('handles network failures', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

      await expect(translateText('Ola', 'EN')).rejects.toMatchObject({
        name: 'AppError',
        status: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Could not reach translation provider',
      });
    });

    it('configures a request timeout of 10 seconds', async () => {
      const timeoutSpy = vi.spyOn(AbortSignal, 'timeout');

      mockJsonResponse({
        character_count: 320,
        character_limit: 500,
      });

      await getUsage();

      expect(timeoutSpy).toHaveBeenCalledWith(10_000);
    });

    it('handles request timeout errors', async () => {
      fetchMock.mockRejectedValueOnce(new DOMException('Request timed out', 'TimeoutError'));

      await expect(getUsage()).rejects.toMatchObject({
        name: 'AppError',
        status: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Could not reach translation provider',
      });
    });

    it('handles invalid JSON responses', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response('invalid json', {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        }),
      );

      await expect(getUsage()).rejects.toMatchObject({
        name: 'AppError',
        status: 502,
        code: 'TRANSLATION_UNAVAILABLE',
        message: 'Invalid response from provider',
      });
    });
  });
});
