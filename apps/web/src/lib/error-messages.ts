import { ApiRequestError, NetworkError } from '@/lib/api';

const MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Check the text and selected languages.',
  INVALID_LANGUAGE: 'The selected language is not accepted by the translator. Choose another one.',
  RATE_LIMITED: 'Too many translations in a short time. Wait a moment and try again.',
  TOO_MANY_REQUESTS: 'The translation service is overloaded. Try again shortly.',
  QUOTA_EXCEEDED: 'The monthly translation quota has been reached. Try again next month.',
  TRANSLATION_UNAVAILABLE: 'The translation service is unavailable.',
  PROVIDER_REJECTED_REQUEST: 'The translation service rejected the request. Try again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Try again.',
};

const FALLBACK = 'Could not translate now. Try again.';

export function describeError(error: unknown, fallback = FALLBACK): string {
  if (error instanceof ApiRequestError) {
    return MESSAGES[error.code] ?? fallback;
  }

  if (error instanceof NetworkError) {
    return 'Could not reach the server. Check your connection.';
  }

  return fallback;
}
