import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3333),
  WEB_ORIGINS: z
    .string()
    .default('http://localhost:3001')
    .transform((value) => value.split(',').map((origin) => origin.trim()))
    .pipe(z.array(z.url()).min(1))
    .transform((origins) => [...new Set(origins.map((origin) => new URL(origin).origin))]),
  DEEPL_API_KEY: z.string().min(10),
  DEEPL_API_URL: z.url().default('https://api-free.deepl.com'),
  MAX_TEXT_LENGTH: z.coerce.number().int().positive().default(1500),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  READ_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(60),
  DAILY_CHARACTER_BUDGET: z.coerce.number().int().positive().default(10_000),
  TRANSLATION_CACHE_TTL_MS: z.coerce.number().int().positive().default(3_600_000),
  TRANSLATION_CACHE_MAX_ENTRIES: z.coerce.number().int().positive().default(500),
  MAX_REQUEST_BODY_BYTES: z.coerce.number().int().positive().default(16_384),
  TRUST_PROXY_CIDRS: z
    .string()
    .default('')
    .transform((value) =>
      value.trim() === '' ? [] : value.split(',').map((entry) => entry.trim()),
    )
    .pipe(
      z.array(
        z
          .union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()])
          .refine((value) => !value.endsWith('/0'), {
            message: 'Trusting all IP addresses is not allowed',
          }),
      ),
    ),
  API_DOCS_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:\n' + z.prettifyError(result.error));
  process.exit(1);
}

export const env = result.data;
