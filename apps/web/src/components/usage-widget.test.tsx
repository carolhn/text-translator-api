// @vitest-environment jsdom

import type { UsageState } from '@/hooks/use-usage';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UsageWidget } from './usage-widget';

const readyState: UsageState = {
  status: 'ready',
  data: {
    usedCharacters: 100000,
    limitCharacters: 500000,
    remainingCharacters: 400000,
  },
};

function renderWidget(state: UsageState = readyState) {
  const onRetry = vi.fn();

  const view = render(<UsageWidget state={state} onRetry={onRetry} />);

  return {
    ...view,
    onRetry,
  };
}

describe('UsageWidget', () => {
  it('renders an accessible trigger button', () => {
    renderWidget();

    const button = screen.getByRole('button', {
      name: 'Indicador de uso da cota',
    });

    expect(button).toBeInTheDocument();

    expect(button).toHaveAttribute('title', 'Indicador de uso da cota');

    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the indicator hidden initially', () => {
    renderWidget();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('opens the indicator when the trigger is clicked', async () => {
    const user = userEvent.setup();

    renderWidget();

    const button = screen.getByRole('button', {
      name: 'Indicador de uso da cota',
    });

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');

    expect(
      await screen.findByRole('progressbar', {
        name: 'Consumo da cota de tradução',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('20%')).toBeInTheDocument();
  });

  it('closes the indicator when the trigger is clicked again', async () => {
    const user = userEvent.setup();

    renderWidget();

    const button = screen.getByRole('button', {
      name: 'Indicador de uso da cota',
    });

    await user.click(button);

    await screen.findByRole('progressbar');

    await user.click(button);

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'false');

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });

  it('closes the indicator when Escape is pressed', async () => {
    const user = userEvent.setup();

    renderWidget();

    const button = screen.getByRole('button', {
      name: 'Indicador de uso da cota',
    });

    await user.click(button);

    await screen.findByRole('progressbar');

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'false');

      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });

  it('forwards the offline state to UsageIndicator', async () => {
    const user = userEvent.setup();

    renderWidget({ status: 'offline' });

    await user.click(
      screen.getByRole('button', {
        name: 'Indicador de uso da cota',
      }),
    );

    expect(await screen.findByText('Cota indisponível offline')).toBeInTheDocument();
  });

  it('forwards the retry callback to UsageIndicator', async () => {
    const user = userEvent.setup();

    const { onRetry } = renderWidget({
      status: 'error',
      message: 'Request failed',
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Indicador de uso da cota',
      }),
    );

    await user.click(
      await screen.findByRole('button', {
        name: 'Tentar novamente',
      }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('updates the indicator while the popover is open', async () => {
    const user = userEvent.setup();

    const { rerender, onRetry } = renderWidget({
      status: 'loading',
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Indicador de uso da cota',
      }),
    );

    expect(await screen.findByText('Consultando uso da cota…')).toBeInTheDocument();

    rerender(<UsageWidget state={readyState} onRetry={onRetry} />);

    expect(await screen.findByText('20%')).toBeInTheDocument();

    expect(screen.queryByText('Consultando uso da cota…')).not.toBeInTheDocument();
  });
});
