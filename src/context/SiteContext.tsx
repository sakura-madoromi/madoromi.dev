import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '../data/profile';

export type Theme = 'dark' | 'light';

interface SiteContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  theme: Theme;
  toggleTheme: () => void;
  skyPaused: boolean;
  toggleSkyPaused: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem('madoromi-locale');
      return saved === 'en' || saved === 'zh' ? saved : 'zh';
    } catch {
      return 'zh';
    }
  });

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('madoromi-theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [skyPaused, setSkyPaused] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0e16' : '#faf8fb');
    try {
      localStorage.setItem('madoromi-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem('madoromi-locale', locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  const setLocale = (next: Locale) => setLocaleState(next);
  const toggleLocale = () => setLocaleState((prev) => (prev === 'zh' ? 'en' : 'zh'));
  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const toggleSkyPaused = () => setSkyPaused((prev) => !prev);

  return (
    <SiteContext.Provider
      value={{ locale, setLocale, toggleLocale, theme, toggleTheme, skyPaused, toggleSkyPaused }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
