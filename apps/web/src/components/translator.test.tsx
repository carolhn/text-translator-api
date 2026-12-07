// @vitest-environment jsdom

import { useLanguages } from '@/hooks/use-languages';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { translate } from '@/lib/api';
import { MAX_TEXT_LENGTH } from '@/lib/config';
import type { TranslationHistoryEntry } from '@/types/translation-history';
import type { TranslateResponse } from '@translator/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Translator } from './translator';

vi.mock('@/hooks/use-languages', () => ({
  useLanguages: vi.fn(),
}));

vi.mock('@/hooks/use-translation-history', () => ({
  useTranslationHistory: vi.fn(),
}));

vi.mock('@/components/translation-history', () => ({
  TranslationHistory: ({
    entries,
    disabled,
    onReuse,
  }: {
    entries: TranslationHistoryEntry[];
    disabled?: boolean;
    onReuse: (entry: TranslationHistoryEntry) => void;
  }) => (
    <div>
      <button type="button" disabled={disabled}>
        Histórico
      </button>
      {entries.map((entry) => (
        <button key={entry.id} type="button" onClick={() => onReuse(entry)}>
          Reutilizar
        </button>
      ))}
    </div>
  ),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();

  return {
    ...actual,
    translate: vi.fn(),
  };
});

const sourceLanguages = [
  { code: 'EN', label: 'Inglês' },
  { code: 'PT', label: 'Português' },
];

const targetLanguages = [
  { code: 'DE', label: 'Alemão' },
  { code: 'PT-BR', label: 'Português (Brasil)' },
];

const readyLanguages = {
  status: 'ready' as const,
  source: sourceLanguages,
  target: targetLanguages,
};

const historyEntry: TranslationHistoryEntry = {
  id: 'history-1',
  text: 'Hello world',
  translatedText: 'Olá mundo',
  sourceLang: 'EN',
  detectedSourceLang: 'EN',
  targetLang: 'PT-BR',
  createdAt: Date.parse('2026-12-01T12:00:00.000Z'),
};

const useLanguagesMock = vi.mocked(useLanguages);
const useTranslationHistoryMock = vi.mocked(useTranslationHistory);
const translateMock = vi.mocked(translate);
const retry = vi.fn();
const refresh = vi.fn(async () => undefined);
const add = vi.fn(async () => undefined);
const remove = vi.fn(async () => undefined);
const clear = vi.fn(async () => undefined);

function renderTranslator(isOnline = true, onTranslationSuccess = vi.fn()) {
  return {
    ...render(
      <Translator isOnline={isOnline} onTranslationSuccess={onTranslationSuccess} />,
    ),
    onTranslationSuccess,
  };
}

describe('Translator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    translateMock.mockReset();

    useLanguagesMock.mockReturnValue({
      state: readyLanguages,
      retry,
    });

    useTranslationHistoryMock.mockReturnValue({
      entries: [],
      loading: false,
      error: null,
      refresh,
      add,
      remove,
      clear,
    });
  });

  it('renders the translation form with the default languages', () => {
    renderTranslator();

    expect(screen.getByText('Text Translator')).toBeInTheDocument();
    expect(screen.getByLabelText('Texto')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'De' })).toHaveTextContent(
      'Detectar automaticamente',
    );
    expect(screen.getByRole('combobox', { name: 'Para' })).toHaveTextContent(
      'Português (Brasil)',
    );
    expect(screen.getByRole('button', { name: 'Traduzir' })).toBeDisabled();
  });

  it('disables language selection and translation while languages are loading', () => {
    useLanguagesMock.mockReturnValue({
      state: { status: 'loading' },
      retry,
    });

    renderTranslator();

    expect(screen.getByRole('combobox', { name: 'De' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Para' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Traduzir' })).toBeDisabled();
  });

  it('shows the language loading error and retries on request', async () => {
    const user = userEvent.setup();

    useLanguagesMock.mockReturnValue({
      state: { status: 'error', message: 'A lista falhou.' },
      retry,
    });

    renderTranslator();

    expect(screen.getByText('Não foi possível carregar os idiomas')).toBeInTheDocument();
    expect(screen.getByText('A lista falhou.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('keeps history available when offline and displays the offline message', () => {
    useLanguagesMock.mockReturnValue({
      state: { status: 'offline' },
      retry,
    });

    renderTranslator(false);

    expect(screen.getByText('Idiomas indisponíveis offline')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Histórico' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Sem conexão' })).toBeDisabled();
  });

  it('translates with automatic source detection and saves the result', async () => {
    const user = userEvent.setup();
    const onTranslationSuccess = vi.fn();

    translateMock.mockResolvedValue({
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });

    renderTranslator(true, onTranslationSuccess);
    await user.type(screen.getByLabelText('Texto'), 'Hello world');
    await user.click(screen.getByRole('button', { name: 'Traduzir' }));

    expect(await screen.findByText('Olá mundo')).toBeInTheDocument();
    expect(screen.getByText('Idioma detectado: Inglês')).toBeInTheDocument();
    expect(translateMock).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
    });
    expect(add).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });
    expect(onTranslationSuccess).toHaveBeenCalledOnce();
  });

  it('submits the selected source and target languages', async () => {
    const user = userEvent.setup();
    const result: TranslateResponse = {
      translatedText: 'Guten Tag',
      detectedSourceLang: 'EN',
    };
    translateMock.mockResolvedValue(result);
    useTranslationHistoryMock.mockReturnValue({
      entries: [historyEntry],
      loading: false,
      error: null,
      refresh,
      add,
      remove,
      clear,
    });

    renderTranslator();

    await user.click(screen.getByRole('button', { name: 'Reutilizar' }));
    await user.click(screen.getByRole('button', { name: 'Traduzir' }));

    expect(translateMock).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
      sourceLang: 'EN',
    });
  });

  it('does not allow blank or oversized input to be submitted', async () => {
    const user = userEvent.setup();

    renderTranslator();

    const input = screen.getByLabelText('Texto');
    const submit = screen.getByRole('button', { name: 'Traduzir' });

    await user.type(input, '   ');
    expect(submit).toBeDisabled();

    fireEvent.change(input, { target: { value: 'x'.repeat(MAX_TEXT_LENGTH + 1) } });

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(`${MAX_TEXT_LENGTH + 1} / ${MAX_TEXT_LENGTH}`)).toBeInTheDocument();
    expect(submit).toBeDisabled();
    expect(translateMock).not.toHaveBeenCalled();
  });

  it('shows an error and does not save when translation fails', async () => {
    const user = userEvent.setup();
    const onTranslationSuccess = vi.fn();
    translateMock.mockRejectedValue(new Error('Unexpected failure'));

    renderTranslator(true, onTranslationSuccess);
    await user.type(screen.getByLabelText('Texto'), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Traduzir' }));

    expect(
      await screen.findByText('Não foi possível traduzir agora. Tente novamente.'),
    ).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
    expect(onTranslationSuccess).not.toHaveBeenCalled();
  });

  it('disables the form and history trigger while translating', async () => {
    const user = userEvent.setup();
    translateMock.mockReturnValue(new Promise<TranslateResponse>(() => {}));

    renderTranslator();
    await user.type(screen.getByLabelText('Texto'), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Traduzir' }));

    expect(screen.getByRole('button', { name: 'Traduzindo…' })).toBeDisabled();
    expect(screen.getByLabelText('Texto')).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'De' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Para' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Histórico' })).toBeDisabled();
  });

  it('reuses a saved translation to restore the text and result', async () => {
    const user = userEvent.setup();
    useTranslationHistoryMock.mockReturnValue({
      entries: [historyEntry],
      loading: false,
      error: null,
      refresh,
      add,
      remove,
      clear,
    });

    renderTranslator();

    await user.click(screen.getByRole('button', { name: 'Histórico' }));
    await user.click(await screen.findByRole('button', { name: 'Reutilizar' }));

    expect(screen.getByLabelText('Texto')).toHaveValue('Hello world');
    expect(screen.getByRole('combobox', { name: 'De' })).toHaveTextContent('Inglês');
    expect(screen.getByRole('combobox', { name: 'Para' })).toHaveTextContent(
      'Português (Brasil)',
    );
    expect(screen.getByText('Olá mundo')).toBeInTheDocument();
  });
});