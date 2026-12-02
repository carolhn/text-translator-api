export interface TranslationHistoryEntry {
  id: string;
  text: string;
  translatedText: string;
  sourceLang?: string;
  detectedSourceLang: string;
  targetLang: string;
  createdAt: number;
}

export type NewTranslationHistoryEntry = Omit<TranslationHistoryEntry, 'id' | 'createdAt'>;
