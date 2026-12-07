// @vitest-environment jsdom

import { useTheme } from '@/hooks/use-theme';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from './theme-provider';

function ThemeConsumer() {
  const { theme, setTheme } = useTheme();

  return (
    <div>
      <span>{theme}</span>

      <button onClick={() => setTheme('light')}>Light</button>

      <button onClick={() => setTheme('dark')}>Dark</button>
    </div>
  );
}

function renderProvider() {
  return render(
    <ThemeProvider>
      <ThemeConsumer />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('ThemeProvider', () => {
  it('renders its children', () => {
    render(
      <ThemeProvider>
        <span>Application content</span>
      </ThemeProvider>,
    );

    expect(screen.getByText('Application content')).toBeInTheDocument();
  });

  it('initializes with the light theme by default', () => {
    renderProvider();

    expect(screen.getByText('light')).toBeInTheDocument();

    expect(document.documentElement).not.toHaveClass('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('restores the previously stored dark theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    renderProvider();

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('applies and persists the dark theme', async () => {
    const user = userEvent.setup();

    renderProvider();

    await user.click(screen.getByRole('button', { name: 'Dark' }));

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('applies and persists the light theme', async () => {
    const user = userEvent.setup();

    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    renderProvider();

    await user.click(screen.getByRole('button', { name: 'Light' }));

    expect(screen.getByText('light')).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('restores the selected theme after remounting', async () => {
    const user = userEvent.setup();

    const { unmount } = renderProvider();

    await user.click(screen.getByRole('button', { name: 'Dark' }));

    unmount();

    renderProvider();

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
  });

  it('allows theme switching when storage is unavailable', async () => {
    const user = userEvent.setup();

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    renderProvider();

    await user.click(screen.getByRole('button', { name: 'Dark' }));

    expect(screen.getByText('dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
  });
});
