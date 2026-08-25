import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';

import { en, kk, ru, type Strings } from './strings';

export type LocaleCode = 'ru' | 'en' | 'kk';

const STORAGE_KEY = 'prime-ai/locale/v1';

const catalogues: Record<LocaleCode, Strings> = { ru, en, kk };

/** Locale tags for Intl formatting, e.g. dates in the history list. */
const intlTags: Record<LocaleCode, string> = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' };

function isLocaleCode(value: unknown): value is LocaleCode {
  return value === 'ru' || value === 'en' || value === 'kk';
}

/**
 * Device-derived default: Kazakh and Russian for their own locales, Russian
 * for the neighbouring CIS locales, English everywhere else. The user's manual
 * choice in the profile overrides this.
 */
export function resolveLocale(): LocaleCode {
  const locales = getLocales();
  for (const locale of locales) {
    const code = locale.languageCode?.toLowerCase();
    if (code === 'kk') return 'kk';
    if (code === 'ru' || code === 'be' || code === 'uk') return 'ru';
    if (code === 'en') return 'en';
  }
  return locales[0]?.regionCode === 'KZ' ? 'ru' : 'en';
}

interface I18n {
  locale: LocaleCode;
  t: Strings;
  /** Locale tag for Intl formatting, e.g. dates in the history list. */
  tag: string;
  /** Persists the choice; it survives restarts and beats the device locale. */
  setLocale(code: LocaleCode): void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({
  children,
  locale: pinned,
}: {
  children: React.ReactNode;
  /** Overridable so screenshots and tests can pin a language. */
  locale?: LocaleCode;
}) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => pinned ?? resolveLocale());

  useEffect(() => {
    if (pinned) return;
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (active && isLocaleCode(raw)) setLocaleState(raw);
    });
    return () => {
      active = false;
    };
  }, [pinned]);

  const setLocale = useCallback((code: LocaleCode) => {
    setLocaleState(code);
    void AsyncStorage.setItem(STORAGE_KEY, code);
  }, []);

  const value = useMemo<I18n>(() => {
    const resolved = pinned ?? locale;
    return { locale: resolved, t: catalogues[resolved], tag: intlTags[resolved], setLocale };
  }, [pinned, locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>.');
  return value;
}

/** Shorthand for the common case of only needing the catalogue. */
export function useStrings(): Strings {
  return useI18n().t;
}
