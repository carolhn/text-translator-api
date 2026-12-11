import {
  AUTO_DETECT,
  areLanguagesEquivalent,
  normalizeLanguageCode,
  type LanguageOption,
} from '@/lib/languages';

const PREFERRED_TARGET_CODES: Record<string, string> = {
  EN: 'EN-US',
  PT: 'PT-BR',
};

export interface SwappedLanguages {
  sourceLang: string;
  targetLang: string;
}

export function swapLanguages(
  sourceLang: string | null,
  targetLang: string,
  sourceOptions: LanguageOption[],
  targetOptions: LanguageOption[],
): SwappedLanguages | null {
  if (!sourceLang || sourceLang === AUTO_DETECT) {
    return null;
  }

  if (areLanguagesEquivalent(sourceLang, targetLang)) {
    return null;
  }

  const newSource =
    sourceOptions.find((option) => option.code === targetLang) ??
    sourceOptions.find((option) => option.code === normalizeLanguageCode(targetLang)) ??
    sourceOptions.find((option) => areLanguagesEquivalent(option.code, targetLang));

  const preferredTargetCode = PREFERRED_TARGET_CODES[normalizeLanguageCode(sourceLang)];

  const newTarget =
    targetOptions.find((option) => option.code === sourceLang) ??
    targetOptions.find((option) => option.code === preferredTargetCode) ??
    targetOptions.find((option) => areLanguagesEquivalent(option.code, sourceLang));

  if (!newSource || !newTarget) {
    return null;
  }

  return {
    sourceLang: newSource.code,
    targetLang: newTarget.code,
  };
}
