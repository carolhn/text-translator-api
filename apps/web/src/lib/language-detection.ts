import { normalizeLanguageCode } from '@/lib/languages';
import { detectAll } from 'tinyld';

const MIN_LETTER_COUNT = 20;
const MIN_CONFIDENCE = 0.8;
const MIN_CONFIDENCE_GAP = 0.2;

export function detectSourceLanguage(text: string): string | null {
  const normalizedText = text.trim();

  const letterCount = normalizedText.match(/\p{L}/gu)?.length ?? 0;

  if (letterCount < MIN_LETTER_COUNT) {
    return null;
  }

  const results = detectAll(normalizedText);

  const [bestMatch, secondMatch] = results;

  if (!bestMatch || bestMatch.accuracy < MIN_CONFIDENCE) {
    return null;
  }

  if (secondMatch && bestMatch.accuracy - secondMatch.accuracy < MIN_CONFIDENCE_GAP) {
    return null;
  }

  return normalizeLanguageCode(bestMatch.lang);
}
