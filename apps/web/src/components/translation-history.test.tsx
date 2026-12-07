// @vitest-environment jsdom

import { TranslationHistory } from '@/components/translation-history';
import type { TranslationHistoryEntry } from '@/types/translation-history';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const entry: TranslationHistoryEntry = {
  id: 'history-1',
  text: 'Hello world',
  translatedText: 'Olá mundo',
  sourceLang: 'EN',
  detectedSourceLang: 'EN',
  targetLang: 'PT-BR',
  createdAt: new Date('2026-12-01T12:00:00.000Z').getTime(),
};

function renderHistory(props: Partial<React.ComponentProps<typeof TranslationHistory>> = {}) {
  const defaultProps = {
    entries: [entry],
    loading: false,
    error: null,
    onReuse: vi.fn(),
    onRemove: vi.fn().mockResolvedValue(undefined),
    onClear: vi.fn().mockResolvedValue(undefined),
    onRetry: vi.fn().mockResolvedValue(undefined),
  };

  return {
    ...render(<TranslationHistory {...defaultProps} {...props} />),
    ...defaultProps,
  };
}

describe('TranslationHistory', () => {
  it('should render the history button', () => {
    renderHistory();

    expect(screen.getByRole('button', { name: /histórico/i })).toBeInTheDocument();
  });

  it('should disable the history button when disabled', () => {
    renderHistory({ disabled: true });

    expect(screen.getByRole('button', { name: /histórico/i })).toBeDisabled();
  });

  it('should open the history when clicking the history button', () => {
    renderHistory();

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByRole('heading', { name: 'Histórico de traduções' })).toBeInTheDocument();
  });

  it('should display an empty state when there are no entries', () => {
    renderHistory({ entries: [] });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByText('Nenhuma tradução salva')).toBeInTheDocument();
    expect(screen.getByText('Suas próximas traduções aparecerão aqui.')).toBeInTheDocument();
  });

  it('should display the loading state', () => {
    renderHistory({ loading: true, entries: [] });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByText('Carregando histórico...')).toBeInTheDocument();
  });

  it('should display the history entry', () => {
    renderHistory();

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByText('Hello world')).toBeInTheDocument();
    expect(screen.getByText('Olá mundo')).toBeInTheDocument();
  });

  it('should display an error and allow retrying', () => {
    const onRetry = vi.fn().mockResolvedValue(undefined);

    renderHistory({
      error: 'Não foi possível carregar o histórico.',
      onRetry,
    });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByText('Não foi possível carregar o histórico.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('should disable retry when loading', () => {
    renderHistory({
      loading: true,
      error: 'Erro ao carregar.',
    });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeDisabled();
  });

  it('should reuse an entry and close the history', async () => {
    const onReuse = vi.fn();

    renderHistory({ onReuse });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /reutilizar/i }));

    expect(onReuse).toHaveBeenCalledWith(entry);

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: 'Histórico de traduções' }),
      ).not.toBeInTheDocument();
    });
  });

  it('should disable reuse when the component is disabled', () => {
    const history = renderHistory();

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    history.rerender(
      <TranslationHistory
        entries={[entry]}
        loading={false}
        error={null}
        disabled
        onReuse={history.onReuse}
        onRemove={history.onRemove}
        onClear={history.onClear}
        onRetry={history.onRetry}
      />,
    );

    expect(screen.getByRole('button', { name: /reutilizar/i })).toBeDisabled();
  });

  it('should remove an entry', async () => {
    const onRemove = vi.fn().mockResolvedValue(undefined);

    renderHistory({ onRemove });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /excluir tradução/i }));

    await waitFor(() => {
      expect(onRemove).toHaveBeenCalledWith('history-1');
    });
  });

  it('should open the clear history confirmation dialog', () => {
    renderHistory();

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /limpar histórico/i }));

    expect(screen.getByRole('heading', { name: 'Limpar histórico?' })).toBeInTheDocument();
  });

  it('should not clear history when canceling the confirmation', () => {
    const onClear = vi.fn().mockResolvedValue(undefined);

    renderHistory({ onClear });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /limpar histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /cancelar/i }));

    expect(onClear).not.toHaveBeenCalled();
  });

  it('should clear history after confirmation', async () => {
    const onClear = vi.fn().mockResolvedValue(undefined);

    renderHistory({ onClear });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /limpar histórico/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));

    await waitFor(() => {
      expect(onClear).toHaveBeenCalledTimes(1);
    });
  });

  it('should not display the clear history button when there are no entries', () => {
    renderHistory({ entries: [] });

    fireEvent.click(screen.getByRole('button', { name: /histórico/i }));

    expect(screen.queryByRole('button', { name: /limpar histórico/i })).not.toBeInTheDocument();
  });
});
