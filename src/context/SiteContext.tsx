import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '../data/profile';

interface SiteContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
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

  const [skyPaused, setSkyPaused] = useState<boolean>(false);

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
  const toggleSkyPaused = () => setSkyPaused((prev) => !prev);

  return (
    <SiteContext.Provider value={{ locale, setLocale, toggleLocale, skyPaused, toggleSkyPaused }}>
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
