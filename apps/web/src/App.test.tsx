// @vitest-environment jsdom

import { useLanguages } from '@/hooks/use-languages';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { useUsage } from '@/hooks/use-usage';
import { translate } from '@/lib/api';
import { detectSourceLanguage } from '@/lib/language-detection';
import { ThemeProvider } from '@/providers/theme-provider';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@/hooks/use-languages', () => ({
  useLanguages: vi.fn(),
}));

vi.mock('@/hooks/use-online-status', () => ({
  useOnlineStatus: vi.fn(),
}));

vi.mock('@/hooks/use-translation-history', () => ({
  useTranslationHistory: vi.fn(),
}));

vi.mock('@/hooks/use-usage', () => ({
  useUsage: vi.fn(),
}));

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();

  return {
    ...actual,
    translate: vi.fn(),
  };
});

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: vi.fn(),
}));

vi.mock('@/lib/language-detection', () => ({
  detectSourceLanguage: vi.fn(),
}));

const sourceLanguages = [
  { code: 'EN', label: 'English' },
  { code: 'PT', label: 'Portuguese' },
];

const targetLanguages = [
  { code: 'DE', label: 'German' },
  { code: 'PT-BR', label: 'Portuguese (Brazil)' },
];

const useLanguagesMock = vi.mocked(useLanguages);
const useOnlineStatusMock = vi.mocked(useOnlineStatus);
const useTranslationHistoryMock = vi.mocked(useTranslationHistory);
const useUsageMock = vi.mocked(useUsage);
const useRegisterSWMock = vi.mocked(useRegisterSW);
const translateMock = vi.mocked(translate);
const retryLanguages = vi.fn();
const refreshHistory = vi.fn(async () => undefined);
const addHistory = vi.fn(async () => undefined);
const removeHistory = vi.fn(async () => undefined);
const clearHistory = vi.fn(async () => undefined);
const refreshUsage = vi.fn();
const setOfflineReady = vi.fn();
const setNeedRefresh = vi.fn();
const updateServiceWorker = vi.fn().mockResolvedValue(undefined);
const detectSourceLanguageMock = vi.mocked(detectSourceLanguage);

function renderApp() {
  return render(
    <ThemeProvider>
      <App />
    </ThemeProvider>,
  );
}

describe('App integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    translateMock.mockReset();
    detectSourceLanguageMock.mockReset();
    detectSourceLanguageMock.mockReturnValue(null);

    useOnlineStatusMock.mockReturnValue(true);
    useLanguagesMock.mockReturnValue({
      state: {
        status: 'ready',
        source: sourceLanguages,
        target: targetLanguages,
      },
      retry: retryLanguages,
    });
    useTranslationHistoryMock.mockReturnValue({
      entries: [],
      loading: false,
      error: null,
      refresh: refreshHistory,
      add: addHistory,
      remove: removeHistory,
      clear: clearHistory,
    });
    useUsageMock.mockReturnValue({
      state: {
        status: 'ready',
        data: {
          usedCharacters: 100_000,
          limitCharacters: 500_000,
          remainingCharacters: 400_000,
        },
      },
      refresh: refreshUsage,
    });
    useRegisterSWMock.mockReturnValue({
      offlineReady: [false, setOfflineReady],
      needRefresh: [false, setNeedRefresh],
      updateServiceWorker,
    });
  });

  it('renders the main application controls and translation form', () => {
    renderApp();

    expect(screen.getByText('Text Translator')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ativar tema escuro' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'History' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Translation quota usage' })).toBeInTheDocument();
    expect(screen.getByLabelText('Text')).toBeInTheDocument();
    expect(screen.queryByText('You are offline')).not.toBeInTheDocument();
  });

  it('shows offline guidance and the offline quota state when disconnected', async () => {
    const user = userEvent.setup();
    useOnlineStatusMock.mockReturnValue(false);
    useLanguagesMock.mockReturnValue({
      state: { status: 'offline' },
      retry: retryLanguages,
    });
    useUsageMock.mockReturnValue({
      state: { status: 'offline' },
      refresh: refreshUsage,
    });

    renderApp();

    expect(screen.getByText('You are offline')).toBeInTheDocument();
    expect(screen.getByText('Languages unavailable offline')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Offline' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Translation quota usage' }));
    expect(await screen.findByText('Quota unavailable offline')).toBeInTheDocument();
    expect(useUsageMock).toHaveBeenCalledWith(false);
    expect(refreshUsage).not.toHaveBeenCalled();
  });

  it('refreshes quota usage after a successful translation', async () => {
    const user = userEvent.setup();
    translateMock.mockResolvedValue({
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });

    renderApp();

    await user.type(screen.getByLabelText('Text'), 'Hello world');
    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Olá mundo')).toBeInTheDocument();
    expect(translateMock).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
    });
    expect(addHistory).toHaveBeenCalledWith({
      text: 'Hello world',
      targetLang: 'PT-BR',
      translatedText: 'Olá mundo',
      detectedSourceLang: 'EN',
    });
    expect(refreshUsage).toHaveBeenCalledOnce();
  });

  it('connects the quota retry action to the app refresh callback', async () => {
    const user = userEvent.setup();
    useUsageMock.mockReturnValue({
      state: { status: 'error', message: 'The quota did not load.' },
      refresh: refreshUsage,
    });

    renderApp();

    await user.click(screen.getByRole('button', { name: 'Translation quota usage' }));
    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(refreshUsage).toHaveBeenCalledOnce();
  });

  it('shows the PWA update prompt inside the application', async () => {
    const user = userEvent.setup();
    useRegisterSWMock.mockReturnValue({
      offlineReady: [false, setOfflineReady],
      needRefresh: [true, setNeedRefresh],
      updateServiceWorker,
    });

    renderApp();

    expect(screen.getByText('New version available')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Atualizar' }));

    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('prevents translation when source and target languages are equivalent', async () => {
    const user = userEvent.setup();

    renderApp();

    await user.type(screen.getByLabelText('Text'), 'Olá, tudo bem?');

    screen.getByRole('combobox', { name: 'From' }).focus();

    await user.keyboard('{Enter}');
    const portugueseOption = await screen.findByRole('option', {
      name: /^Portuguese$/,
    });

    portugueseOption.focus();

    await user.keyboard('{Enter}');

    expect(screen.getByText('Translation not required')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();

    expect(translateMock).not.toHaveBeenCalled();
    expect(addHistory).not.toHaveBeenCalled();
    expect(refreshUsage).not.toHaveBeenCalled();
  });

  it('allows translation again after selecting a different target language', async () => {
    const user = userEvent.setup();

    renderApp();

    await user.type(screen.getByLabelText('Text'), 'Olá, tudo bem?');

    screen.getByRole('combobox', { name: 'From' }).focus();
    await user.keyboard('{Enter}');
    const portugueseOption = await screen.findByRole('option', {
      name: /^Portuguese$/,
    });

    portugueseOption.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();

    screen.getByRole('combobox', { name: 'To' }).focus();
    await user.keyboard('{Enter}');
    const germanOption = await screen.findByRole('option', {
      name: /^German$/,
    });
    germanOption.focus();
    await user.keyboard('{Enter}');

    expect(screen.queryByText('Translation not required')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Translate' })).toBeEnabled();
  });

  it('prevents redundant translations when automatic detection matches the target language', async () => {
    const user = userEvent.setup();

    detectSourceLanguageMock.mockReturnValue('PT');

    renderApp();

    await user.type(screen.getByLabelText('Text'), 'Hoje está um dia muito bonito para passear.');

    expect(screen.getByText('Translation not required')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Translate' })).toBeDisabled();
    expect(translateMock).not.toHaveBeenCalled();
    expect(addHistory).not.toHaveBeenCalled();
    expect(refreshUsage).not.toHaveBeenCalled();
  });

  it('allows translation when the detected language differs from the target language', async () => {
    const user = userEvent.setup();

    detectSourceLanguageMock.mockReturnValue('EN');

    translateMock.mockResolvedValue({
      translatedText: 'Olá, como você está?',
      detectedSourceLang: 'EN',
    });

    renderApp();

    const text = 'Hello, how are you doing today?';

    await user.type(screen.getByLabelText('Text'), text);

    expect(screen.queryByText('Translation not required')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Olá, como você está?')).toBeInTheDocument();
    expect(translateMock).toHaveBeenCalledOnce();
    expect(translateMock).toHaveBeenCalledWith({
      text,
      targetLang: 'PT-BR',
    });
    expect(addHistory).toHaveBeenCalledOnce();
    expect(refreshUsage).toHaveBeenCalledOnce();
  });

  it('allows translation when automatic language detection is inconclusive', async () => {
    const user = userEvent.setup();

    detectSourceLanguageMock.mockReturnValue(null);

    translateMock.mockResolvedValue({
      translatedText: 'Olá',
      detectedSourceLang: 'EN',
    });

    renderApp();

    await user.type(screen.getByLabelText('Text'), 'Hello');

    expect(screen.getByRole('button', { name: 'Translate' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Translate' }));

    expect(await screen.findByText('Olá')).toBeInTheDocument();
    expect(translateMock).toHaveBeenCalledWith({
      text: 'Hello',
      targetLang: 'PT-BR',
    });
  });
});
