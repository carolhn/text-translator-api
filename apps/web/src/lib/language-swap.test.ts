import { swapLanguages } from '@/lib/language-swap';
import { AUTO_DETECT, type LanguageOption } from '@/lib/languages';
import { describe, expect, it } from 'vitest';

const sourceOptions: LanguageOption[] = [
  { code: 'EN', label: 'English' },
  { code: 'PT', label: 'Portuguese' },
  { code: 'FR', label: 'French' },
  { code: 'DE', label: 'German' },
  { code: 'ES', label: 'Spanish' },
];

const targetOptions: LanguageOption[] = [
  { code: 'EN-US', label: 'English (United States)' },
  { code: 'EN-GB', label: 'English (United Kingdom)' },
  { code: 'PT-BR', label: 'Portuguese (Brazil)' },
  { code: 'PT-PT', label: 'Portuguese (Portugal)' },
  { code: 'FR', label: 'French' },
  { code: 'DE', label: 'German' },
  { code: 'ES', label: 'Spanish' },
];

describe('swapLanguages', () => {
  it.each([
    ['EN', 'PT-BR', 'PT', 'EN-US'],
    ['PT', 'EN-US', 'EN', 'PT-BR'],
    ['EN', 'PT-PT', 'PT', 'EN-US'],
    ['PT', 'EN-GB', 'EN', 'PT-BR'],
    ['FR', 'DE', 'DE', 'FR'],
    ['ES', 'FR', 'FR', 'ES'],
  ])('swaps %s and %s to %s and %s', (source, target, expectedSource, expectedTarget) => {
    expect(swapLanguages(source, target, sourceOptions, targetOptions)).toEqual({
      sourceLang: expectedSource,
      targetLang: expectedTarget,
    });
  });

  it.each([null, '', AUTO_DETECT])(
    'returns null when the source language is unknown: %s',
    (source) => {
      expect(swapLanguages(source, 'PT-BR', sourceOptions, targetOptions)).toBeNull();
    },
  );

  it.each([
    ['PT', 'PT-BR'],
    ['EN', 'EN-US'],
    ['EN', 'EN-GB'],
    ['FR', 'FR'],
  ])('returns null for equivalent languages: %s and %s', (source, target) => {
    expect(swapLanguages(source, target, sourceOptions, targetOptions)).toBeNull();
  });

  it('returns null when the new source language is unavailable', () => {
    expect(
      swapLanguages(
        'EN',
        'PT-BR',
        sourceOptions.filter((option) => option.code !== 'PT'),
        targetOptions,
      ),
    ).toBeNull();
  });

  it('returns null when the new target language is unavailable', () => {
    expect(
      swapLanguages(
        'EN',
        'PT-BR',
        sourceOptions,
        targetOptions.filter((option) => !option.code.startsWith('EN')),
      ),
    ).toBeNull();
  });

  it('falls back to an available regional target variant', () => {
    expect(
      swapLanguages(
        'EN',
        'PT-BR',
        sourceOptions,
        targetOptions.filter((option) => option.code !== 'EN-US'),
      ),
    ).toEqual({
      sourceLang: 'PT',
      targetLang: 'EN-GB',
    });
  });

  it('falls back to an equivalent regional source variant', () => {
    expect(
      swapLanguages(
        'EN',
        'PT-BR',
        [{ code: 'PT-PT', label: 'Portuguese (Portugal)' }],
        targetOptions,
      ),
    ).toEqual({
      sourceLang: 'PT-PT',
      targetLang: 'EN-US',
    });
  });

  it('preserves an exact target variant when available', () => {
    expect(swapLanguages('EN-GB', 'PT-BR', sourceOptions, targetOptions)).toEqual({
      sourceLang: 'PT',
      targetLang: 'EN-GB',
    });
  });

  it('returns null when language options are empty', () => {
    expect(swapLanguages('EN', 'PT-BR', [], [])).toBeNull();
  });
});
