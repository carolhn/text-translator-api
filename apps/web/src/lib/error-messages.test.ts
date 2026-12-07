import { describe, expect, it } from 'vitest';
import { ApiRequestError, NetworkError } from './api';
import { describeError } from './error-messages';

describe('describeError', () => {
  it.each([
    ['VALIDATION_ERROR', 'Check the text and selected languages.'],
    [
      'INVALID_LANGUAGE',
      'The selected language is not accepted by the translator. Choose another one.',
    ],
    ['RATE_LIMITED', 'Too many translations in a short time. Wait a moment and try again.'],
    ['TOO_MANY_REQUESTS', 'The translation service is overloaded. Try again shortly.'],
    ['QUOTA_EXCEEDED', 'The monthly translation quota has been reached. Try again next month.'],
    ['TRANSLATION_UNAVAILABLE', 'The translation service is unavailable.'],
    ['PROVIDER_REJECTED_REQUEST', 'The translation service rejected the request. Try again.'],
    ['INTERNAL_ERROR', 'Something went wrong on our side. Try again.'],
  ])('returns the localized message for %s', (code, message) => {
    const error = new ApiRequestError(400, code, 'API error');

    expect(describeError(error)).toBe(message);
  });

  it('returns the default fallback for an unknown API error', () => {
    const error = new ApiRequestError(500, 'UNKNOWN_ERROR', 'Unexpected error');

    expect(describeError(error)).toBe('Could not translate now. Try again.');
  });

  it('returns a custom fallback for an unknown API error', () => {
    const error = new ApiRequestError(500, 'UNKNOWN_ERROR', 'Unexpected error');

    expect(describeError(error, 'Custom fallback')).toBe('Custom fallback');
  });

  it.each(['network', 'timeout'] as const)(
    'returns a connection message for %s errors',
    (reason) => {
      expect(describeError(new NetworkError(reason))).toBe(
        'Could not reach the server. Check your connection.',
      );
    },
  );

  it('returns the default fallback for unexpected errors', () => {
    expect(describeError(new Error('Unexpected error'))).toBe(
      'Could not translate now. Try again.',
    );
  });

  it('returns a custom fallback for unexpected errors', () => {
    expect(describeError(new Error('Unexpected error'), 'Custom fallback')).toBe('Custom fallback');
  });

  it.each([null, undefined, 'Unexpected error'])('handles non-Error values: %s', (error) => {
    expect(describeError(error)).toBe('Could not translate now. Try again.');
  });

  it('prioritizes a known API message over a custom fallback', () => {
    const error = new ApiRequestError(503, 'QUOTA_EXCEEDED', 'Quota exceeded');

    expect(describeError(error, 'Custom fallback')).toBe(
      'The monthly translation quota has been reached. Try again next month.',
    );
  });
});
