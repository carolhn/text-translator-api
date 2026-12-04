import { ThemeContext } from '@/contexts/theme-context';
import { applyTheme, getStoredTheme, persistTheme } from '@/lib/theme';
import type { Theme } from '@/types/theme';
import { useLayoutEffect, useState, type ReactNode } from 'react';

type ThemeProviderProps = {
  children: ReactNode;
};

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  useLayoutEffect(() => {
    applyTheme(theme);
    persistTheme(theme);
  }, [theme]);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}
