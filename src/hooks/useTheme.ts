import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types/mona';
import { DEVICE_THEME_STORAGE_KEY } from '../utils/localCacheGuard';

function resolveInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(DEVICE_THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system';
}

export function useTheme(preferredTheme?: ThemeMode) {
  const [themeMode, setThemeMode] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    if (preferredTheme && (preferredTheme === 'light' || preferredTheme === 'dark' || preferredTheme === 'system')) {
      setThemeMode(preferredTheme);
      window.localStorage.setItem(DEVICE_THEME_STORAGE_KEY, preferredTheme);
    }
  }, [preferredTheme]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark = themeMode === 'dark' || (themeMode === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#120A17' : '#5B2358');
      }
    };

    applyTheme();
    window.localStorage.setItem(DEVICE_THEME_STORAGE_KEY, themeMode);

    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);

  const toggleLightDark = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    setThemeMode(isCurrentlyDark ? 'light' : 'dark');
  };

  return { themeMode, setThemeMode, toggleLightDark };
}
