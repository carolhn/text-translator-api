// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, getStoredTheme, isValidTheme, persistTheme, THEME_STORAGE_KEY } from './theme';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('isValidTheme', () => {
  it.each(['light', 'dark'])('accepts the %s theme', (theme) => {
    expect(isValidTheme(theme)).toBe(true);
  });

  it.each(['system', 'blue', '', null, undefined, 123])('rejects an invalid theme: %s', (theme) => {
    expect(isValidTheme(theme)).toBe(false);
  });
});

describe('getStoredTheme', () => {
  it('returns light when no theme is stored', () => {
    expect(getStoredTheme()).toBe('light');
  });

  it.each(['light', 'dark'] as const)('returns the stored %s theme', (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    expect(getStoredTheme()).toBe(theme);
  });

  it('returns light when the stored theme is invalid', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'system');

    expect(getStoredTheme()).toBe('light');
  });

  it('returns light when localStorage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    expect(getStoredTheme()).toBe('light');
  });
});

describe('persistTheme', () => {
  it.each(['light', 'dark'] as const)('persists the %s theme', (theme) => {
    persistTheme(theme);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(theme);
  });

  it('overwrites a previously stored theme', () => {
    persistTheme('light');
    persistTheme('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('does not throw when localStorage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });

    expect(() => persistTheme('dark')).not.toThrow();
  });
});

describe('applyTheme', () => {
  it('adds the dark class when the dark theme is applied', () => {
    applyTheme('dark');

    expect(document.documentElement).toHaveClass('dark');
  });

  it('removes the dark class when the light theme is applied', () => {
    document.documentElement.classList.add('dark');

    applyTheme('light');

    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('preserves unrelated document classes', () => {
    document.documentElement.classList.add('custom-class');

    try {
      applyTheme('dark');
      applyTheme('light');

      expect(document.documentElement).toHaveClass('custom-class');
    } finally {
      document.documentElement.classList.remove('custom-class');
    }
  });
});
