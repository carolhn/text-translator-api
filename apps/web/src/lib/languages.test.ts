import {
  areLanguagesEquivalent,
  buildLanguageOptions,
  normalizeLanguageCode,
} from '@/lib/languages';
import { describe, expect, it } from 'vitest';

describe('buildLanguageOptions', () => {
  it('keeps the shortest code when several codes share a name', () => {
    const options = buildLanguageOptions([
      { code: 'DE-DE', name: 'German' },
      { code: 'DE', name: 'German' },
      { code: 'DE-CH', name: 'German (Swiss)' },
    ]);

    expect(options.map((option) => option.code).sort()).toEqual(['DE', 'DE-CH']);
  });

  it('keeps regional variants that have different names', () => {
    const options = buildLanguageOptions([
      { code: 'EN-GB', name: 'English (British)' },
      { code: 'EN-US', name: 'English (American)' },
    ]);

    expect(options.map((option) => option.code).sort()).toEqual(['EN-GB', 'EN-US']);
  });

  it('falls back to the API name when the code cannot be localized', () => {
    const [option] = buildLanguageOptions([{ code: 'not a code!', name: 'Whatever' }]);

    expect(option?.label).toBe('Whatever');
  });

  it('returns an empty array when no languages are available', () => {
    expect(buildLanguageOptions([])).toEqual([]);
  });

  it('localizes language names into English', () => {
    const options = buildLanguageOptions([
      { code: 'EN', name: 'English' },
      { code: 'PT', name: 'Portuguese' },
    ]);

    expect(options).toEqual([
      { code: 'EN', label: 'English' },
      { code: 'PT', label: 'Portuguese' },
    ]);
  });

  it('sorts languages alphabetically by their localized labels', () => {
    const options = buildLanguageOptions([
      { code: 'PT', name: 'Portuguese' },
      { code: 'EN', name: 'English' },
      { code: 'DE', name: 'German' },
    ]);

    expect(options.map((option) => option.label)).toEqual(['English', 'German', 'Portuguese']);
  });

  it('keeps an existing shorter code when a longer variant appears', () => {
    const options = buildLanguageOptions([
      { code: 'DE', name: 'German' },
      { code: 'DE-DE', name: 'German' },
    ]);

    expect(options).toEqual([{ code: 'DE', label: 'German' }]);
  });

  it('falls back to the API name when the localized label matches the code', () => {
    const options = buildLanguageOptions([{ code: 'qaa', name: 'Custom language' }]);

    expect(options).toEqual([{ code: 'qaa', label: 'Custom language' }]);
  });

  it('prioritizes preferred languages before alphabetical ordering', () => {
    const options = buildLanguageOptions(
      [
        { code: 'DE', name: 'German' },
        { code: 'PT', name: 'Portuguese' },
        { code: 'FR', name: 'French' },
        { code: 'EN', name: 'English' },
        { code: 'AR', name: 'Arabic' },
      ],
      ['EN', 'PT'],
    );

    expect(options.map((option) => option.code)).toEqual(['EN', 'PT', 'AR', 'FR', 'DE']);
  });

  it('does not add preferred languages that are unavailable', () => {
    const options = buildLanguageOptions([{ code: 'DE', name: 'German' }], ['EN', 'PT']);

    expect(options.map((option) => option.code)).toEqual(['DE']);
  });

  it('does not duplicate preferred languages', () => {
    const options = buildLanguageOptions(
      [
        { code: 'EN', name: 'English' },
        { code: 'EN', name: 'English' },
        { code: 'PT', name: 'Portuguese' },
      ],
      ['EN', 'PT'],
    );

    expect(options.map((option) => option.code)).toEqual(['EN', 'PT']);
  });
});

describe('normalizeLanguageCode', () => {
  it.each([
    ['PT', 'PT'],
    ['PT-BR', 'PT'],
    ['PT-PT', 'PT'],
    ['EN-US', 'EN'],
    ['en-gb', 'EN'],
    [' pt-br ', 'PT'],
    ['', ''],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeLanguageCode(input)).toBe(expected);
  });
});

describe('areLanguagesEquivalent', () => {
  it.each([
    ['PT', 'PT-BR'],
    ['PT-BR', 'PT-PT'],
    ['EN', 'EN-US'],
    ['EN-US', 'EN-GB'],
    ['en', 'EN'],
  ])('recognizes %s and %s as equivalent', (source, target) => {
    expect(areLanguagesEquivalent(source, target)).toBe(true);
  });

  it.each([
    ['EN', 'PT-BR'],
    ['PT', 'ES'],
    ['auto', 'PT-BR'],
    ['EN', 'auto'],
    ['auto', 'auto'],
    ['', ''],
  ])('recognizes %s and %s as non-equivalent', (source, target) => {
    expect(areLanguagesEquivalent(source, target)).toBe(false);
  });
});
