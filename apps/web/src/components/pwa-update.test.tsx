// @vitest-environment jsdom

import { useRegisterSW } from 'virtual:pwa-register/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PwaUpdate } from './pwa-update';

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: vi.fn(),
}));

const useRegisterSWMock = vi.mocked(useRegisterSW);
const setOfflineReady = vi.fn();
const setNeedRefresh = vi.fn();
const updateServiceWorker = vi.fn().mockResolvedValue(undefined);

describe('PwaUpdate', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    useRegisterSWMock.mockReturnValue({
      offlineReady: [false, setOfflineReady],
      needRefresh: [false, setNeedRefresh],
      updateServiceWorker,
    });
  });

  it('renders nothing when there is no offline-ready or update state', () => {
    render(<PwaUpdate />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the offline-ready message without an update action', () => {
    useRegisterSWMock.mockReturnValue({
      offlineReady: [true, setOfflineReady],
      needRefresh: [false, setNeedRefresh],
      updateServiceWorker,
    });

    render(<PwaUpdate />);

    expect(screen.getByRole('status')).toHaveTextContent('Aplicação disponível offline');
    expect(screen.getByText(/consultar seu histórico mesmo sem internet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atualizar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument();
  });

  it('dismisses the offline-ready message', async () => {
    const user = userEvent.setup();
    useRegisterSWMock.mockReturnValue({
      offlineReady: [true, setOfflineReady],
      needRefresh: [false, setNeedRefresh],
      updateServiceWorker,
    });

    render(<PwaUpdate />);
    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(setOfflineReady).toHaveBeenCalledWith(false);
    expect(setNeedRefresh).toHaveBeenCalledWith(false);
  });

  it('offers to update the application and reloads after confirmation', async () => {
    const user = userEvent.setup();
    useRegisterSWMock.mockReturnValue({
      offlineReady: [false, setOfflineReady],
      needRefresh: [true, setNeedRefresh],
      updateServiceWorker,
    });

    render(<PwaUpdate />);

    expect(screen.getByRole('status')).toHaveTextContent('Nova versão disponível');
    expect(screen.getByText(/utilizar a versão mais recente/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Atualizar' }));

    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('dismisses the update notice without starting an update', async () => {
    const user = userEvent.setup();
    useRegisterSWMock.mockReturnValue({
      offlineReady: [false, setOfflineReady],
      needRefresh: [true, setNeedRefresh],
      updateServiceWorker,
    });

    render(<PwaUpdate />);
    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(setOfflineReady).toHaveBeenCalledWith(false);
    expect(setNeedRefresh).toHaveBeenCalledWith(false);
    expect(updateServiceWorker).not.toHaveBeenCalled();
  });
});
