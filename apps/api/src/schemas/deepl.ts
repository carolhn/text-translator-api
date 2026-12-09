import { z } from 'zod';

export const deepLTranslationResponseSchema = z.object({
  translations: z
    .array(
      z.object({
        detected_source_language: z.string().min(1),
        text: z.string(),
      }),
    )
    .min(1),
});

export const deepLLanguageSchema = z.object({
  language: z.string().min(1),
  name: z.string().min(1),
});

export const deepLLanguagesResponseSchema = z.array(deepLLanguageSchema);

export type DeepLTranslationResponse = z.infer<typeof deepLTranslationResponseSchema>;

export type DeepLLanguage = z.infer<typeof deepLLanguageSchema>;
