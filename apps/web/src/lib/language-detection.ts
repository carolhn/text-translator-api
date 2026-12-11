import { normalizeLanguageCode } from '@/lib/languages';
import { detectAll } from 'tinyld';

const MIN_LETTER_COUNT = 10;
const SHORT_TEXT_THRESHOLD = 20;

const MIN_CONFIDENCE = 0.8;
const MIN_SHORT_TEXT_CONFIDENCE = 0.95;
const MIN_CONFIDENCE_GAP = 0.2;

export function detectSourceLanguage(text: string): string | null {
  const normalizedText = text.trim();

  const letterCount = normalizedText.match(/\p{L}/gu)?.length ?? 0;

  if (letterCount < MIN_LETTER_COUNT) {
    return null;
  }

  const minConfidence =
    letterCount < SHORT_TEXT_THRESHOLD ? MIN_SHORT_TEXT_CONFIDENCE : MIN_CONFIDENCE;

  const results = detectAll(normalizedText);

  const [bestMatch, secondMatch] = results;

  if (!bestMatch || bestMatch.accuracy < minConfidence) {
    return null;
  }

  if (secondMatch && bestMatch.accuracy - secondMatch.accuracy < MIN_CONFIDENCE_GAP) {
    return null;
  }

  return normalizeLanguageCode(bestMatch.lang);
}
