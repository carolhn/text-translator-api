import { getLanguages } from '@/lib/api';
import { describeError } from '@/lib/error-messages';
import { buildLanguageOptions, type LanguageOption } from '@/lib/languages';
import { useEffect, useState } from 'react';

type LanguagesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; source: LanguageOption[]; target: LanguageOption[] };

export function useLanguages() {
  const [state, setState] = useState<LanguagesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getLanguages()
      .then(({ source, target }) => {
        if (!active) return;
        setState({
          status: 'ready',
          source: buildLanguageOptions(source),
          target: buildLanguageOptions(target),
        });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', message: describeError(error) });
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  return { state, retry };
}
