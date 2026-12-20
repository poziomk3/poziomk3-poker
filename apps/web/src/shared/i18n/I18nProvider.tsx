import { type ReactNode, createContext, useContext, useEffect } from 'react';
import { DEFAULT_LOCALE, type Locale } from './locale';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** The language the app is shown in. Without a provider it is the default, which is what tests use. */
export const useLocale = (): Locale => useContext(LocaleContext);

/** Makes `locale` the language below it, and tells the browser (screen readers, hyphenation, spell check). */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}
