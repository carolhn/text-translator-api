import { ApiRequestError, NetworkError } from '@/lib/api';

const MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Confira o texto e os idiomas escolhidos.',
  INVALID_LANGUAGE: 'Esse idioma não é aceito pelo tradutor. Escolha outro.',
  RATE_LIMITED: 'Muitas traduções em pouco tempo. Aguarde um instante e tente de novo.',
  TOO_MANY_REQUESTS: 'O serviço de tradução está sobrecarregado. Tente em instantes.',
  QUOTA_EXCEEDED: 'A cota mensal de traduções acabou. Volte no próximo mês.',
  TRANSLATION_UNAVAILABLE: 'O serviço de tradução está indisponível no momento.',
  PROVIDER_REJECTED_REQUEST: 'O serviço de tradução recusou o pedido. Tente novamente.',
  INTERNAL_ERROR: 'Algo deu errado do nosso lado. Tente novamente.',
};

const FALLBACK = 'Não foi possível traduzir agora. Tente novamente.';

export function describeError(error: unknown, fallback = FALLBACK): string {
  if (error instanceof ApiRequestError) {
    return MESSAGES[error.code] ?? fallback;
  }

  if (error instanceof NetworkError) {
    return 'Não foi possível falar com o servidor. Verifique sua conexão.';
  }

  return fallback;
}
