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

export const deepLUsageResponseSchema = z.object({
  character_count: z.number().int().nonnegative(),
  character_limit: z.number().int().nonnegative(),
});

export type DeepLTranslationResponse = z.infer<typeof deepLTranslationResponseSchema>;

export type DeepLLanguage = z.infer<typeof deepLLanguageSchema>;

export type DeepLUsageResponse = z.infer<typeof deepLUsageResponseSchema>;
