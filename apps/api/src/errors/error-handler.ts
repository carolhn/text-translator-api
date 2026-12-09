import type { ApiError } from '@translator/shared';
import type { NextFunction, Request, Response } from 'express';
import { createAppError, isAppError } from './app-error';

function sendError(res: Response, status: number, body: ApiError): void {
  res.locals.errorCode = body.code;

  res.status(status).json(body);
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (isAppError(err)) {
    sendError(res, err.status, {
      code: err.code,
      message: err.message,
    });

    return;
  }

  if (isPayloadTooLargeError(err)) {
    sendError(res, 413, {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body exceeds the allowed size',
    });

    return;
  }

  if (isBodyParseError(err)) {
    sendError(res, 400, {
      code: 'INVALID_JSON',
      message: 'Request body is not valid JSON',
    });

    return;
  }

  sendError(res, 500, {
    code: 'INTERNAL_ERROR',
    message: 'Unexpected error',
  });
}

export function notFoundHandler(req: Request, _res: Response) {
  throw createAppError(404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found`);
}

function isBodyParseError(err: unknown) {
  return err instanceof SyntaxError && 'type' in err && err.type === 'entity.parse.failed';
}

function isPayloadTooLargeError(err: unknown) {
  return err instanceof Error && 'type' in err && err.type === 'entity.too.large';
}
