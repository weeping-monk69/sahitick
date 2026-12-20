'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabaseClient';
import type { Language } from '@/types/diagnostic';

const STORAGE_KEY = 'sahitick_lang_v1';

export interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const DEFAULT_CONTEXT: LanguageContextValue = {
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
};

const LanguageContext = createContext<LanguageContextValue>(DEFAULT_CONTEXT);

export function pickLang(
  lang: Language,
  en: string,
  hi?: string | null
): string {
  return lang === 'hi' && hi && hi.trim().length > 0 ? hi : en;
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'hi') {
        setLangState('hi');
      }
    } catch {
      // Ignore storage access failures in private browsing contexts
    }
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }

    // Non-blocking Supabase profile preference sync
    void (async () => {
      try {
        const client = getSupabaseBrowserClient();
        if (!client) return;
        const {
          data: { user },
        } = await client.auth.getUser();
        if (!user) return;
        await client
          .from('profiles')
          .update({ preferred_language: next })
          .eq('id', user.id);
      } catch {
        // Never throw or block UI
      }
    })();
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'hi' : 'en');
  }, [lang, setLang]);

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, toggleLang }),
    [lang, setLang, toggleLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext) ?? DEFAULT_CONTEXT;
}
