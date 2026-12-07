// @vitest-environment jsdom

import { useLanguages } from '@/hooks/use-languages';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useTranslationHistory } from '@/hooks/use-translation-history';
import { useUsage } from '@/hooks/use-usage';
import { translate } from '@/lib/api';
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

const sourceLanguages = [
  { code: 'EN', label: 'Inglês' },
  { code: 'PT', label: 'Português' },
];

const targetLanguages = [
  { code: 'DE', label: 'Alemão' },
  { code: 'PT-BR', label: 'Português (Brasil)' },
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
    expect(screen.getByRole('button', { name: 'Histórico' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Indicador de uso da cota' })).toBeInTheDocument();
    expect(screen.getByLabelText('Texto')).toBeInTheDocument();
    expect(screen.queryByText('Você está offline')).not.toBeInTheDocument();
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

    expect(screen.getByText('Você está offline')).toBeInTheDocument();
    expect(screen.getByText('Idiomas indisponíveis offline')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sem conexão' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Indicador de uso da cota' }));

    expect(await screen.findByText('Cota indisponível offline')).toBeInTheDocument();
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

    await user.type(screen.getByLabelText('Texto'), 'Hello world');
    await user.click(screen.getByRole('button', { name: 'Traduzir' }));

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
      state: { status: 'error', message: 'A cota não carregou.' },
      refresh: refreshUsage,
    });

    renderApp();

    await user.click(screen.getByRole('button', { name: 'Indicador de uso da cota' }));
    await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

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

    expect(screen.getByText('Nova versão disponível')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Atualizar' }));

    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });
});
