import {
  clearHistory,
  deleteTranslation,
  getHistory,
  MAX_HISTORY_ENTRIES,
  saveTranslation,
} from '@/lib/translation-history';
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';

const translation = {
  text: 'Good morning',
  translatedText: 'Bom dia',
  sourceLang: 'EN',
  detectedSourceLang: 'EN',
  targetLang: 'PT-BR',
};

describe('translation history', () => {
  beforeEach(async () => {
    await clearHistory();
  });

  it('returns an empty history initially', async () => {
    expect(await getHistory()).toEqual([]);
  });

  it('saves a successful translation', async () => {
    const entry = await saveTranslation(translation);

    expect(entry.id).toBeDefined();
    expect(entry.createdAt).toBeGreaterThan(0);

    expect(await getHistory()).toEqual([entry]);
  });

  it('supports automatic language detection', async () => {
    const entry = await saveTranslation({
      text: 'Hello',
      translatedText: 'Olá',
      detectedSourceLang: 'EN',
      targetLang: 'PT-BR',
    });

    expect(entry.sourceLang).toBeUndefined();
    expect(entry.detectedSourceLang).toBe('EN');
  });

  it('generates unique identifiers', async () => {
    const first = await saveTranslation(translation);
    const second = await saveTranslation(translation);

    expect(first.id).not.toBe(second.id);
  });

  it('deletes an individual translation', async () => {
    const first = await saveTranslation(translation);
    const second = await saveTranslation(translation);

    await deleteTranslation(first.id);

    expect(await getHistory()).toEqual([second]);
  });

  it('clears the translation history', async () => {
    await saveTranslation(translation);
    await saveTranslation(translation);

    await clearHistory();

    expect(await getHistory()).toEqual([]);
  });

  it('limits the number of stored translations', async () => {
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i++) {
      await saveTranslation({
        ...translation,
        text: `Translation ${i}`,
      });
    }

    expect(await getHistory()).toHaveLength(MAX_HISTORY_ENTRIES);
  });
});
