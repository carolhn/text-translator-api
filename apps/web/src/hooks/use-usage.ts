import { getUsage } from '@/lib/api';
import { describeError } from '@/lib/error-messages';
import type { UsageResponse } from '@translator/shared';
import { useEffect, useState } from 'react';

export type UsageState =
  | { status: 'loading' }
  | { status: 'offline' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: UsageResponse };

export function useUsage(isOnline: boolean) {
  const [state, setState] = useState<UsageState>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isOnline) return;

    const controller = new AbortController();

    getUsage({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;

        setState({
          status: 'ready',
          data,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        setState({
          status: 'error',
          message: describeError(
            error,
            'Não foi possível consultar o uso da cota. Tente novamente.',
          ),
        });
      });

    return () => {
      controller.abort();
    };
  }, [attempt, isOnline]);

  function refresh() {
    if (!isOnline) return;

    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  const currentState: UsageState = isOnline ? state : { status: 'offline' };

  return {
    state: currentState,
    refresh,
  };
}
