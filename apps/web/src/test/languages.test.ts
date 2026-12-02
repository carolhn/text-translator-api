import { buildLanguageOptions } from '@/lib/languages';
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
});
