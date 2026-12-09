import type { Language } from '@translator/shared';

export interface LanguageOption {
  code: string;
  label: string;
}

export const AUTO_DETECT = 'auto';

export function normalizeLanguageCode(code: string): string {
  return code.trim().toUpperCase().split('-')[0] ?? '';
}

export function areLanguagesEquivalent(sourceLang: string, targetLang: string): boolean {
  const source = normalizeLanguageCode(sourceLang);
  const target = normalizeLanguageCode(targetLang);

  if (!source || !target || source === 'AUTO' || target === 'AUTO') {
    return false;
  }

  return source === target;
}

const displayNames = new Intl.DisplayNames(['en'], { type: 'language' });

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
    .sort((a, b) => a.label.localeCompare(b.label, 'en'));
}
