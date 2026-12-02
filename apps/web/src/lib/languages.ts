import type { Language } from '@translator/shared';

export interface LanguageOption {
  code: string;
  label: string;
}

export const AUTO_DETECT = 'auto';

const displayNames = new Intl.DisplayNames(['pt-BR'], { type: 'language' });

function localizedLabel({ code, name }: Language): string {
  try {
    const label = displayNames.of(code);
    if (label && label !== code) return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return name;
  }
  return name;
}

export function buildLanguageOptions(languages: Language[]): LanguageOption[] {
  const byName = new Map<string, Language>();

  for (const language of languages) {
    const current = byName.get(language.name);
    if (!current || language.code.length < current.code.length) {
      byName.set(language.name, language);
    }
  }

  return [...byName.values()]
    .map((language) => ({ code: language.code, label: localizedLabel(language) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}
