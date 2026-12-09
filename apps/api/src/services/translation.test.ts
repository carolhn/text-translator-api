import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppError } from '../errors/app-error';

const { translateTextMock } = vi.hoisted(() => ({
  translateTextMock: vi.fn(),
}));

vi.mock('../providers/deepl', () => ({
  translateText: translateTextMock,
}));

const { recordMetricMock } = vi.hoisted(() => ({
  recordMetricMock: vi.fn(),
}));

vi.mock('../lib/metrics', () => ({
  recordMetric: recordMetricMock,
}));

describe('translateWithDeepL', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns and caches a successful translation', async () => {
    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    await expect(translateWithDeepL('Ola', 'EN', 'PT')).resolves.toEqual({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });
    await expect(translateWithDeepL('Ola', 'EN', 'PT')).resolves.toEqual({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });

    expect(translateTextMock).toHaveBeenCalledTimes(1);
    expect(translateTextMock).toHaveBeenCalledWith('Ola', 'EN', 'PT');
  });

  it('forwards an omitted source language', async () => {
    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    await translateWithDeepL('Ola', 'EN');

    expect(translateTextMock).toHaveBeenCalledWith('Ola', 'EN', undefined);
  });

  it('maps provider language rejection to INVALID_LANGUAGE', async () => {
    translateTextMock.mockRejectedValue(
      createAppError(502, 'PROVIDER_REJECTED_REQUEST', 'Rejected'),
    );

    const { translateWithDeepL } = await import('./translation');

    await expect(translateWithDeepL('Ola', 'XX')).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_LANGUAGE',
      message: 'Invalid language or text rejected by DeepL',
    });
  });

  it('preserves provider and unexpected errors', async () => {
    const providerError = createAppError(429, 'TOO_MANY_REQUESTS', 'Try again');
    translateTextMock.mockRejectedValueOnce(providerError);

    const { translateWithDeepL } = await import('./translation');

    await expect(translateWithDeepL('Ola', 'EN')).rejects.toBe(providerError);

    const unexpectedError = new Error('unexpected');
    translateTextMock.mockRejectedValueOnce(unexpectedError);

    await expect(translateWithDeepL('Oi', 'EN')).rejects.toBe(unexpectedError);
  });

  it('throws TRANSLATION_UNAVAILABLE when the provider returns no translations', async () => {
    translateTextMock.mockResolvedValue({ translations: [] });

    const { translateWithDeepL } = await import('./translation');

    await expect(translateWithDeepL('Ola', 'EN')).rejects.toMatchObject({
      status: 502,
      code: 'TRANSLATION_UNAVAILABLE',
      message: 'Empty response from provider',
    });
  });

  it('deduplicates concurrent identical translations', async () => {
    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    const results = await Promise.all([
      translateWithDeepL('Ola', 'EN', 'PT'),
      translateWithDeepL('Ola', 'EN', 'PT'),
      translateWithDeepL('Ola', 'EN', 'PT'),
    ]);

    expect(results).toEqual(
      Array.from({ length: 3 }, () => ({
        translatedText: 'Hello',
        detectedSourceLang: 'PT',
      })),
    );

    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('allows retrying after a failed concurrent translation', async () => {
    translateTextMock.mockRejectedValueOnce(
      createAppError(502, 'TRANSLATION_UNAVAILABLE', 'Provider failed'),
    );

    const { translateWithDeepL } = await import('./translation');

    const results = await Promise.allSettled([
      translateWithDeepL('Ola', 'EN'),
      translateWithDeepL('Ola', 'EN'),
    ]);

    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(translateTextMock).toHaveBeenCalledTimes(1);

    translateTextMock.mockResolvedValueOnce({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    await expect(translateWithDeepL('Ola', 'EN')).resolves.toEqual({
      translatedText: 'Hello',
      detectedSourceLang: 'PT',
    });
    expect(translateTextMock).toHaveBeenCalledTimes(2);
  });

  it('blocks translations when the daily character budget is exhausted', async () => {
    vi.stubEnv('DAILY_CHARACTER_BUDGET', '5');

    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    await translateWithDeepL('Ola!!', 'EN');

    await expect(translateWithDeepL('Oi', 'EN')).rejects.toMatchObject({
      status: 503,
      code: 'DAILY_BUDGET_EXCEEDED',
    });

    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('does not consume additional budget for cached translations', async () => {
    vi.stubEnv('DAILY_CHARACTER_BUDGET', '3');

    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    const first = await translateWithDeepL('Ola', 'EN');
    const second = await translateWithDeepL('Ola', 'EN');

    expect(second).toEqual(first);
    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('reserves the character budget only once for identical concurrent translations', async () => {
    vi.stubEnv('DAILY_CHARACTER_BUDGET', '3');

    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    const results = await Promise.all([
      translateWithDeepL('Ola', 'EN'),
      translateWithDeepL('Ola', 'EN'),
      translateWithDeepL('Ola', 'EN'),
    ]);

    expect(results).toHaveLength(3);

    expect(results[0]).toEqual(results[1]);
    expect(results[1]).toEqual(results[2]);

    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('prevents concurrent different translations from exceeding the budget', async () => {
    vi.stubEnv('DAILY_CHARACTER_BUDGET', '3');

    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    const results = await Promise.allSettled([
      translateWithDeepL('Ola', 'EN'),
      translateWithDeepL('Oi', 'EN'),
    ]);

    expect(results[0].status).toBe('fulfilled');

    expect(results[1]).toMatchObject({
      status: 'rejected',
      reason: {
        status: 503,
        code: 'DAILY_BUDGET_EXCEEDED',
      },
    });

    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('records provider requests and cache hits', async () => {
    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    await translateWithDeepL('Ola', 'EN');

    await translateWithDeepL('Ola', 'EN');

    expect(recordMetricMock).toHaveBeenNthCalledWith(1, {
      event: 'translation.provider_request',
      reservedCharacters: 3,
      dailyReservedCharacters: 3,
      dailyLimitCharacters: 10_000,
    });

    expect(recordMetricMock).toHaveBeenNthCalledWith(2, {
      event: 'translation.cache_hit',
    });

    expect(recordMetricMock).toHaveBeenCalledTimes(2);
    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });

  it('records coalesced concurrent translations', async () => {
    translateTextMock.mockResolvedValue({
      translations: [{ text: 'Hello', detected_source_language: 'PT' }],
    });

    const { translateWithDeepL } = await import('./translation');

    await Promise.all([translateWithDeepL('Ola', 'EN'), translateWithDeepL('Ola', 'EN')]);

    expect(recordMetricMock).toHaveBeenNthCalledWith(1, {
      event: 'translation.provider_request',
      reservedCharacters: 3,
      dailyReservedCharacters: 3,
      dailyLimitCharacters: 10_000,
    });

    expect(recordMetricMock).toHaveBeenNthCalledWith(2, {
      event: 'translation.coalesced',
    });

    expect(recordMetricMock).toHaveBeenCalledTimes(2);
    expect(translateTextMock).toHaveBeenCalledTimes(1);
  });
});
