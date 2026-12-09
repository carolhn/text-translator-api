import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { createAppError } from '../errors/app-error';

function createRateLimiter(limit: number) {
  return rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(createAppError(429, 'RATE_LIMITED', 'Too many requests, please try again later'));
    },
  });
}

export function createTranslateRateLimit() {
  return createRateLimiter(env.RATE_LIMIT_MAX);
}

export function createReadRateLimit() {
  return createRateLimiter(env.READ_RATE_LIMIT_MAX);
}
