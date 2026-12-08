import type { RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const knownRoutes = new Set(['/translate', '/languages', '/usage']);

const knownErrorCodes = new Set([
  'VALIDATION_ERROR',
  'INVALID_LANGUAGE',
  'INVALID_JSON',
  'PAYLOAD_TOO_LARGE',
  'RATE_LIMITED',
  'TOO_MANY_REQUESTS',
  'DAILY_BUDGET_EXCEEDED',
  'QUOTA_EXCEEDED',
  'TRANSLATION_UNAVAILABLE',
  'PROVIDER_REJECTED_REQUEST',
  'INTERNAL_ERROR',
  'NOT_FOUND',
]);

export const requestLogger: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const startedAt = performance.now();

  const route = knownRoutes.has(req.path) ? req.path : 'unknown';

  res.locals.requestId = requestId;

  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const durationMs = Number((performance.now() - startedAt).toFixed(2));

    const statusCode = res.statusCode;

    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    const errorCode: unknown = res.locals.errorCode;

    const sanitizedErrorCode =
      typeof errorCode === 'string' && knownErrorCodes.has(errorCode)
        ? errorCode
        : 'UNCLASSIFIED_ERROR';

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        event: 'request.completed',
        requestId,
        method: req.method,
        route,
        statusCode,
        durationMs,
        ...(statusCode >= 400 && {
          errorCode: sanitizedErrorCode,
        }),
      }),
    );
  });

  next();
};
