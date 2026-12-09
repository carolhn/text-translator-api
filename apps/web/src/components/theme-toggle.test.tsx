// @vitest-environment jsdom

import { THEME_STORAGE_KEY } from '@/lib/theme';
import { ThemeProvider } from '@/providers/theme-provider';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from './theme-toggle';

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('ThemeToggle', () => {
  it('renders the dark theme action by default', () => {
    renderToggle();

    const button = screen.getByRole('button', {
      name: 'Ativar tema escuro',
    });

    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('title', 'Ativar tema escuro');
  });

  it('renders the light theme action when dark theme is active', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    renderToggle();

    const button = screen.getByRole('button', {
      name: 'Ativar tema claro',
    });

    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('title', 'Ativar tema claro');
  });

  it('switches from light to dark theme', async () => {
    const user = userEvent.setup();

    renderToggle();

    await user.click(
      screen.getByRole('button', {
        name: 'Ativar tema escuro',
      }),
    );

    expect(document.documentElement).toHaveClass('dark');

    expect(
      screen.getByRole('button', {
        name: 'Ativar tema claro',
      }),
    ).toBeInTheDocument();

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('switches from dark to light theme', async () => {
    const user = userEvent.setup();

    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    renderToggle();

    await user.click(
      screen.getByRole('button', {
        name: 'Ativar tema claro',
      }),
    );

    expect(document.documentElement).not.toHaveClass('dark');

    expect(
      screen.getByRole('button', {
        name: 'Ativar tema escuro',
      }),
    ).toBeInTheDocument();

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('supports keyboard navigation and activation', async () => {
    const user = userEvent.setup();

    renderToggle();

    const button = screen.getByRole('button', {
      name: 'Ativar tema escuro',
    });

    await user.tab();

    expect(button).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(document.documentElement).toHaveClass('dark');

    await user.keyboard(' ');

    expect(document.documentElement).not.toHaveClass('dark');
  });
});
