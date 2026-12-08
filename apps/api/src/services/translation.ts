import type { TranslateResponse } from '@translator/shared';
import { env } from '../config/env';
import { createAppError, isAppError } from '../errors/app-error';
import { createCharacterBudget } from '../lib/character-budget';
import { createMemoryCache } from '../lib/memory-cache';
import { recordMetric } from '../lib/metrics';
import { translateText, type DeepLTranslationResponse } from '../providers/deepl';

const cache = createMemoryCache<TranslateResponse>({
  ttlMs: env.TRANSLATION_CACHE_TTL_MS,
  maxEntries: env.TRANSLATION_CACHE_MAX_ENTRIES,
});

const inFlightTranslations = new Map<string, Promise<TranslateResponse>>();
const characterBudget = createCharacterBudget(env.DAILY_CHARACTER_BUDGET);

export async function translateWithDeepL(
  text: string,
  targetLang: string,
  sourceLang?: string,
): Promise<TranslateResponse> {
  const key = JSON.stringify([text, targetLang, sourceLang ?? null]);

  const cached = cache.get(key);

  if (cached) {
    recordMetric({
      event: 'translation.cache_hit',
    });

    return cached;
  }

  const pending = inFlightTranslations.get(key);

  if (pending) {
    recordMetric({
      event: 'translation.coalesced',
    });

    return pending;
  }

  const reservation = characterBudget.reserve(text);

  recordMetric({
    event: 'translation.provider_request',
    ...reservation,
  });

  const translation = fetchTranslation(text, targetLang, sourceLang);

  inFlightTranslations.set(key, translation);

  try {
    const result = await translation;

    cache.set(key, result);

    return result;
  } finally {
    inFlightTranslations.delete(key);
  }
}

async function fetchTranslation(
  text: string,
  targetLang: string,
  sourceLang?: string,
): Promise<TranslateResponse> {
  let data: DeepLTranslationResponse;

  try {
    data = await translateText(text, targetLang, sourceLang);
  } catch (err) {
    if (isAppError(err) && err.code === 'PROVIDER_REJECTED_REQUEST') {
      throw createAppError(400, 'INVALID_LANGUAGE', 'Invalid language or text rejected by DeepL');
    }
    throw err;
  }

  const first = data.translations[0];

  if (!first) {
    throw createAppError(502, 'TRANSLATION_UNAVAILABLE', 'Empty response from provider');
  }

  return {
    translatedText: first.text,
    detectedSourceLang: first.detected_source_language,
  };
}
