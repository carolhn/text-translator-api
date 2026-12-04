import type { Theme } from '@/types/theme';

export const THEME_STORAGE_KEY = 'text-translator-theme';

export function isValidTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark';
}

export function getStoredTheme(): Theme {
  try {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);

    return isValidTheme(storedTheme) ? storedTheme : 'light';
  } catch {
    return 'light';
  }
}

export function persistTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme switching remains available when storage is unavailable.
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}
