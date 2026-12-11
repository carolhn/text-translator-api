import { getLanguages } from '@/lib/api';
import { describeError } from '@/lib/error-messages';
import { buildLanguageOptions, type LanguageOption } from '@/lib/languages';
import { useEffect, useState } from 'react';

type LanguagesState =
  | { status: 'loading' }
  | { status: 'offline' }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      source: LanguageOption[];
      target: LanguageOption[];
    };

export function useLanguages(isOnline: boolean) {
  const [state, setState] = useState<LanguagesState>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getLanguages({ signal: controller.signal })
      .then(({ source, target }) => {
        if (controller.signal.aborted) return;

        setState({
          status: 'ready',
          source: buildLanguageOptions(source, ['EN', 'PT']),
          target: buildLanguageOptions(target, ['EN-US', 'EN-GB', 'PT-BR', 'PT-PT']),
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        if (!isOnline) {
          setState((previous) => (previous.status === 'ready' ? previous : { status: 'offline' }));

          return;
        }

        setState({
          status: 'error',
          message: describeError(error),
        });
      });

    return () => {
      controller.abort();
    };
  }, [attempt, isOnline]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  return { state, retry };
}
