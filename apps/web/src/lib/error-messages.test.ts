import { describe, expect, it } from 'vitest';
import { ApiRequestError, NetworkError } from './api';
import { describeError } from './error-messages';

describe('describeError', () => {
  it.each([
    ['VALIDATION_ERROR', 'Confira o texto e os idiomas escolhidos.'],
    ['INVALID_LANGUAGE', 'Esse idioma não é aceito pelo tradutor. Escolha outro.'],
    ['RATE_LIMITED', 'Muitas traduções em pouco tempo. Aguarde um instante e tente de novo.'],
    ['TOO_MANY_REQUESTS', 'O serviço de tradução está sobrecarregado. Tente em instantes.'],
    ['QUOTA_EXCEEDED', 'A cota mensal de traduções acabou. Volte no próximo mês.'],
    ['TRANSLATION_UNAVAILABLE', 'O serviço de tradução está indisponível no momento.'],
    ['PROVIDER_REJECTED_REQUEST', 'O serviço de tradução recusou o pedido. Tente novamente.'],
    ['INTERNAL_ERROR', 'Algo deu errado do nosso lado. Tente novamente.'],
  ])('returns the localized message for %s', (code, message) => {
    const error = new ApiRequestError(400, code, 'API error');

    expect(describeError(error)).toBe(message);
  });

  it('returns the default fallback for an unknown API error', () => {
    const error = new ApiRequestError(500, 'UNKNOWN_ERROR', 'Unexpected error');

    expect(describeError(error)).toBe('Não foi possível traduzir agora. Tente novamente.');
  });

  it('returns a custom fallback for an unknown API error', () => {
    const error = new ApiRequestError(500, 'UNKNOWN_ERROR', 'Unexpected error');

    expect(describeError(error, 'Custom fallback')).toBe('Custom fallback');
  });

  it.each(['network', 'timeout'] as const)(
    'returns a connection message for %s errors',
    (reason) => {
      expect(describeError(new NetworkError(reason))).toBe(
        'Não foi possível falar com o servidor. Verifique sua conexão.',
      );
    },
  );

  it('returns the default fallback for unexpected errors', () => {
    expect(describeError(new Error('Unexpected error'))).toBe(
      'Não foi possível traduzir agora. Tente novamente.',
    );
  });

  it('returns a custom fallback for unexpected errors', () => {
    expect(describeError(new Error('Unexpected error'), 'Custom fallback')).toBe('Custom fallback');
  });

  it.each([null, undefined, 'Unexpected error'])('handles non-Error values: %s', (error) => {
    expect(describeError(error)).toBe('Não foi possível traduzir agora. Tente novamente.');
  });

  it('prioritizes a known API message over a custom fallback', () => {
    const error = new ApiRequestError(503, 'QUOTA_EXCEEDED', 'Quota exceeded');

    expect(describeError(error, 'Custom fallback')).toBe(
      'A cota mensal de traduções acabou. Volte no próximo mês.',
    );
  });
});
