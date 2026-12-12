// @vitest-environment jsdom

import { useLanguages } from '@/hooks/use-languages';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { translate } from '@/lib/api';
import { MAX_TEXT_LENGTH } from '@/lib/config';
import { detectSourceLanguage } from '@/lib/language-detection';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Translator } from './translator';

vi.mock('@/components/translation-history', () => ({
  TranslationHistory: ({
    onReuse,
  }: {
    onReuse: (entry: {
      id: string;
      text: string;
      translatedText: string;
      detectedSourceLang: string;
      targetLang: string;
      createdAt: number;
    }) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onReuse({
          id: 'history-1',
          text: 'Saved source text',
          translatedText: 'Texto salvo',
          detectedSourceLang: 'EN',
          targetLang: 'PT-BR',
          createdAt: 0,
        })
      }
    >
      Reuse saved translation
    </button>
  ),
}));

vi.mock('@/hooks/use-languages', () => ({
  useLanguages: vi.fn(),
}));

vi.mock('@/hooks/use-translation-history', () => ({
  useTranslationHistory: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api')>()),
  translate: vi.fn(),
}));

vi.mock('@/lib/language-detection', () => ({
  detectSourceLanguage: vi.fn(),
}));

const sourceLanguages = [
  { code: 'EN', label: 'English' },
  { code: 'PT', label: 'Portuguese' },
];

const targetLanguages = [
  { code: 'PT-BR', label: 'Portuguese (Brazil)' },
  { code: 'EN-US', label: 'English (United States)' },
  { code: 'EN-GB', label: 'English (United Kingdom)' },
  { code: 'PT-PT', label: 'Portuguese (Portugal)' },
];

const useLanguagesMock = vi.mocked(useLanguages);
const useTranslationHistoryMock = vi.mocked(useTranslationHistory);
const translateMock = vi.mocked(translate);
const detectSourceLanguageMock = vi.mocked(detectSourceLanguage);
const retry = vi.fn();
const add = vi.fn(async () => undefined);
const remove = vi.fn(async () => undefined);
const clear = vi.fn(async () => undefined);
const refresh = vi.fn(async () => undefined);

function renderTranslator(
  options: {
    isOnline?: boolean;
    languages?: ReturnType<typeof useLanguages>['state'];
  } = {},
) {
  useLanguagesMock.mockReturnValue({
    state:
      options.languages ??
      ({
        status: 'ready',
        source: sourceLanguages,
        target: targetLanguages,
      } as const),
    retry,
  });

  return render(<Translator isOnline={options.isOnline ?? true} />);
}

async function selectAutoDetect(user: ReturnType<typeof userEvent.setup>) {
  screen.getByRole('combobox', { name: 'From' }).focus();

  await user.keyboard('{Enter}');

  const option = await screen.findByRole('option', {
    name: 'Detect automatically',
  });

  option.focus();

  await user.keyboard('{Enter}');
}

describe('Translator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    translateMock.mockReset();
    detectSourceLanguageMock.mockReset();
    detectSourceLanguageMock.mockReturnValue(null);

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

  it('saves a successful translation in history', async () => {
    const user = userEvent.setup();
    translateMock.mockResolvedValue({
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });

    renderTranslator();

    await user.type(screen.getByLabelText('Text'), 'Hello world');
    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Olá mundo')).toBeInTheDocument();
    expect(add).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });
  });

  it('shows a translation error without saving to history', async () => {
    const user = userEvent.setup();
    translateMock.mockRejectedValue(new Error('request failed'));

    renderTranslator();

    await user.type(screen.getByLabelText('Text'), 'Hello world');
    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Could not translate now. Try again.')).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });

  it('does not submit empty, offline, or over-limit text', async () => {
    const user = userEvent.setup();
    const { rerender } = renderTranslator({ isOnline: false });

    expect(screen.getByRole('button', { name: 'Offline' })).toBeDisabled();
    await user.type(screen.getByLabelText('Text'), 'Hello');
    expect(translateMock).not.toHaveBeenCalled();

    useLanguagesMock.mockReturnValue({
      state: {
        status: 'ready',
        source: sourceLanguages,
        target: targetLanguages,
      },
      retry,
    });
    rerender(<Translator isOnline />);
    const textarea = screen.getByLabelText('Text');
    detectSourceLanguageMock.mockClear();
    fireEvent.change(textarea, { target: { value: ' '.repeat(MAX_TEXT_LENGTH + 1) } });

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();
    expect(detectSourceLanguageMock).not.toHaveBeenCalled();
    expect(translateMock).not.toHaveBeenCalled();
  });

  it('shows a language loading error and retries when requested', async () => {
    const user = userEvent.setup();

    renderTranslator({
      languages: { status: 'error', message: 'Language service unavailable.' },
    });

    expect(screen.getByText('Could not load languages')).toBeInTheDocument();
    expect(screen.getByText('Language service unavailable.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();
  });

  it('shows offline language guidance and disables language-dependent controls', () => {
    renderTranslator({ isOnline: false, languages: { status: 'offline' } });

    expect(screen.getByText('Languages unavailable offline')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'From' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'To' })).toBeDisabled();
  });

  it('blocks an automatically detected translation into the same language', async () => {
    const user = userEvent.setup();
    detectSourceLanguageMock.mockReturnValue('PT');

    renderTranslator();

    await selectAutoDetect(user);
    await user.type(screen.getByLabelText('Text'), 'Portuguese sentence long enough to detect.');

    expect(screen.getByText('Translation not required')).toBeInTheDocument();
    expect(screen.getByText(/already in the selected target language/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();
    expect(translateMock).not.toHaveBeenCalled();
  });

  it('reuses a saved translation and displays its detected code when languages are offline', async () => {
    const user = userEvent.setup();

    renderTranslator({ languages: { status: 'offline' }, isOnline: false });

    await user.click(screen.getByRole('button', { name: 'Reuse saved translation' }));

    expect(screen.getByLabelText('Text')).toHaveValue('Saved source text');
    expect(screen.getByText('Texto salvo')).toBeInTheDocument();
    expect(screen.getByText('Detected language: EN')).toBeInTheDocument();
    expect(translateMock).not.toHaveBeenCalled();
  });

  it('falls back to the language code when a detected language has no label', async () => {
    const user = userEvent.setup();
    translateMock.mockResolvedValue({
      translatedText: 'Hallo',
      detectedSourceLang: 'UNKNOWN',
    });

    renderTranslator();

    await user.type(screen.getByLabelText('Text'), 'Hello there');
    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Detected language: UNKNOWN')).toBeInTheDocument();
  });

  it('defaults to automatic detection and Brazilian Portuguese', () => {
    render(<Translator isOnline={true} />);

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent(
      'Detect automatically',
    );

    expect(screen.getByRole('combobox', { name: 'To' })).toHaveTextContent('Portuguese (Brazil)');
  });

  it('disables language swap when automatic detection is inconclusive', () => {
    detectSourceLanguageMock.mockReturnValue(null);

    render(<Translator isOnline={true} />);

    expect(screen.getByRole('button', { name: 'Swap languages' })).toBeDisabled();
  });

  it('swaps manually selected languages', async () => {
    const user = userEvent.setup();

    render(<Translator isOnline={true} />);

    screen.getByRole('combobox', { name: 'From' }).focus();
    await user.keyboard('{Enter}');

    const option = await screen.findByRole('option', {
      name: 'English',
    });

    option.focus();
    await user.keyboard('{Enter}');

    await user.click(screen.getByRole('button', { name: 'Swap languages' }));

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent('Portuguese');
    expect(screen.getByRole('combobox', { name: 'To' })).toHaveTextContent(
      'English (United States)',
    );

    expect(translateMock).not.toHaveBeenCalled();
  });
  it('uses the translated text as input after swapping languages', async () => {
    const user = userEvent.setup();

    translateMock.mockResolvedValue({
      translatedText: 'Eu adoro comida brasileira.',
      detectedSourceLang: 'EN',
    });

    render(<Translator isOnline={true} />);

    await user.type(screen.getByLabelText('Text'), 'I love Brazilian food.');

    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Eu adoro comida brasileira.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Swap languages' }));

    expect(screen.getByLabelText('Text')).toHaveValue('Eu adoro comida brasileira.');
    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent('Portuguese');
    expect(screen.getByRole('combobox', { name: 'To' })).toHaveTextContent(
      'English (United States)',
    );
    expect(screen.queryByText('Detected language: English')).not.toBeInTheDocument();
    expect(translateMock).toHaveBeenCalledOnce();
  });

  it('swaps languages using the locally detected source language', async () => {
    const user = userEvent.setup();

    detectSourceLanguageMock.mockReturnValue('EN');

    render(<Translator isOnline={true} />);

    await user.type(screen.getByLabelText('Text'), 'I need to work');

    const swapButton = screen.getByRole('button', {
      name: 'Swap languages',
    });

    expect(swapButton).toBeEnabled();

    await user.click(swapButton);

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveTextContent('Portuguese');
    expect(screen.getByRole('combobox', { name: 'To' })).toHaveTextContent(
      'English (United States)',
    );

    expect(screen.getByLabelText('Text')).toHaveValue('I need to work');
    expect(translateMock).not.toHaveBeenCalled();
  });

  it('does not display the copy button before translating', () => {
    render(<Translator isOnline={true} />);

    expect(screen.queryByRole('button', { name: 'Copy translation' })).not.toBeInTheDocument();
  });

  it('copies a successful translation to the clipboard', async () => {
    const user = userEvent.setup();

    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    translateMock.mockResolvedValue({
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });

    render(<Translator isOnline={true} />);

    await user.type(screen.getByLabelText('Text'), 'Hello world');

    await user.click(screen.getByRole('button', { name: /^Translate$/ }));

    await user.click(await screen.findByRole('button', { name: 'Copy translation' }));

    expect(writeText).toHaveBeenCalledWith('Olá mundo');
    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  });

  it('resets copy feedback when a new translation is displayed', async () => {
    const user = userEvent.setup();

    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    translateMock
      .mockResolvedValueOnce({
        translatedText: 'Olá mundo',
        detectedSourceLang: 'EN',
      })
      .mockResolvedValueOnce({
        translatedText: 'Bom dia',
        detectedSourceLang: 'EN',
      });

    render(<Translator isOnline={true} />);

    const textarea = screen.getByLabelText('Text');
    const translateButton = screen.getByRole('button', {
      name: /^Translate$/,
    });

    await user.type(textarea, 'Hello world');
    await user.click(translateButton);

    await user.click(await screen.findByRole('button', { name: 'Copy translation' }));

    expect(await screen.findByRole('button', { name: 'Copied!' })).toBeInTheDocument();

    await user.clear(textarea);
    await user.type(textarea, 'Good morning');
    await user.click(translateButton);

    expect(await screen.findByText('Bom dia')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Copy translation' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Copied!' })).not.toBeInTheDocument();
  });
});
