// @vitest-environment jsdom

import type { UsageState } from '@/hooks/use-usage';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UsageIndicator } from './usage-indicator';

function createReadyState(usedCharacters: number, limitCharacters = 500000): UsageState {
  return {
    status: 'ready',
    data: {
      usedCharacters,
      limitCharacters,
      remainingCharacters: Math.max(0, limitCharacters - usedCharacters),
    },
  };
}

function renderIndicator(state: UsageState) {
  const onRetry = vi.fn();

  const view = render(<UsageIndicator state={state} onRetry={onRetry} />);

  return {
    ...view,
    onRetry,
  };
}

describe('UsageIndicator', () => {
  it('renders the indicator title and description', () => {
    renderIndicator({ status: 'loading' });

    expect(screen.getByText('Indicador de uso da cota')).toBeInTheDocument();

    expect(
      screen.getByText('Acompanhe a quantidade de caracteres disponíveis para tradução.'),
    ).toBeInTheDocument();
  });

  it('renders the loading state', () => {
    renderIndicator({ status: 'loading' });

    expect(screen.getByRole('status')).toHaveTextContent('Consultando uso da cota…');

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders the offline state', () => {
    renderIndicator({ status: 'offline' });

    expect(screen.getByText('Cota indisponível offline')).toBeInTheDocument();

    expect(
      screen.getByText('Conecte-se à internet para consultar o consumo atualizado da sua cota.'),
    ).toBeInTheDocument();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('renders the error state with the provided message', () => {
    renderIndicator({
      status: 'error',
      message: 'Connection failed',
    });

    expect(screen.getByText('Não foi possível consultar a cota')).toBeInTheDocument();

    expect(screen.getByText('Connection failed')).toBeInTheDocument();
  });

  it('calls onRetry when the retry button is clicked', async () => {
    const user = userEvent.setup();

    const { onRetry } = renderIndicator({
      status: 'error',
      message: 'Request failed',
    });

    await user.click(
      screen.getByRole('button', {
        name: 'Tentar novamente',
      }),
    );

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders used, total and remaining characters', () => {
    renderIndicator(createReadyState(100000));

    expect(screen.getByText('100.000 de 500.000')).toBeInTheDocument();

    expect(screen.getByText('400.000 caracteres restantes')).toBeInTheDocument();

    expect(screen.getByText('20%')).toBeInTheDocument();
  });

  it('renders an accessible progress bar', () => {
    renderIndicator(createReadyState(250000));

    const progress = screen.getByRole('progressbar', {
      name: 'Consumo da cota de tradução',
    });

    expect(progress).toHaveAttribute('aria-valuenow', '50');
    expect(progress).toHaveAttribute('aria-valuemin', '0');
    expect(progress).toHaveAttribute('aria-valuemax', '100');
  });

  it('formats decimal percentages using Brazilian Portuguese', () => {
    renderIndicator(createReadyState(125500));

    expect(screen.getByText('25,1%')).toBeInTheDocument();
  });

  it('does not render warnings below the warning threshold', () => {
    renderIndicator(createReadyState(395000));

    expect(screen.queryByText('Atenção ao consumo')).not.toBeInTheDocument();

    expect(screen.queryByText('Cota quase esgotada')).not.toBeInTheDocument();

    expect(screen.queryByText('Cota esgotada')).not.toBeInTheDocument();
  });

  it('renders a warning when usage reaches 80 percent', () => {
    renderIndicator(createReadyState(400000));

    expect(screen.getByText('Atenção ao consumo')).toBeInTheDocument();

    expect(screen.getByText('Você está se aproximando do limite da cota.')).toBeInTheDocument();
  });

  it('keeps the warning below the critical threshold', () => {
    renderIndicator(createReadyState(470000));

    expect(screen.getByText('Atenção ao consumo')).toBeInTheDocument();

    expect(screen.queryByText('Cota quase esgotada')).not.toBeInTheDocument();
  });

  it('renders a critical warning when usage reaches 95 percent', () => {
    renderIndicator(createReadyState(475000));

    expect(screen.getByText('Cota quase esgotada')).toBeInTheDocument();

    expect(
      screen.getByText('Restam poucos caracteres disponíveis para tradução.'),
    ).toBeInTheDocument();

    expect(screen.queryByText('Atenção ao consumo')).not.toBeInTheDocument();
  });

  it('renders the exhausted quota message at 100 percent', () => {
    renderIndicator(createReadyState(500000));

    expect(screen.getByText('Cota esgotada')).toBeInTheDocument();

    expect(screen.getByText('O limite de caracteres foi atingido.')).toBeInTheDocument();

    expect(screen.getByText('0 caracteres restantes')).toBeInTheDocument();
  });

  it('limits the progress value to 100 percent', () => {
    renderIndicator(createReadyState(550000));

    expect(screen.getByText('100%')).toBeInTheDocument();

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');

    expect(screen.getByText('Cota esgotada')).toBeInTheDocument();
  });

  it('renders zero percent when no characters have been used', () => {
    renderIndicator(createReadyState(0));

    expect(screen.getByText('0%')).toBeInTheDocument();

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });

  it('updates the displayed content when the state changes', () => {
    const { rerender, onRetry } = renderIndicator({
      status: 'loading',
    });

    expect(screen.getByText('Consultando uso da cota…')).toBeInTheDocument();

    rerender(<UsageIndicator state={createReadyState(100000)} onRetry={onRetry} />);

    expect(screen.queryByText('Consultando uso da cota…')).not.toBeInTheDocument();

    expect(screen.getByText('20%')).toBeInTheDocument();
  });
});
