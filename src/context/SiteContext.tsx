import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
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
  // Always start in 'zh' so client hydration matches SSG HTML with zero mismatch
  const [locale, setLocaleState] = useState<Locale>('zh');
  const [skyPaused, setSkyPaused] = useState<boolean>(false);
  const loadedSavedLocale = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('madoromi-locale');
      if (saved === 'en' || saved === 'zh') {
        setLocaleState(saved);
      }
    } catch {
      // ignore storage errors
    } finally {
      loadedSavedLocale.current = true;
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    if (!loadedSavedLocale.current) return;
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
