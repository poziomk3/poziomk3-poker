import { useMemo } from 'react';
import { DEFAULT_LOCALE, type Locale } from './locale';
import { format, type Params } from './format';
import { useLocale } from './I18nProvider';

type Catalog = Readonly<Record<string, string>>;

/** Turns a message key into text. Components get one from `useText()`, pure code is handed one. */
export type Translate<E extends Catalog> = (key: keyof E & string, params?: Params) => string;

/** Every catalog defined so far, so one test can check them all. Not for use by the app. */
const registry: Array<{ en: Catalog } & Partial<Record<string, Catalog>>> = [];
export const allCatalogs = () => registry;

type Others<E extends Catalog> = Partial<Record<Exclude<Locale, 'en'>, Partial<E>>>;

/**
 * Defines the text of one area of the app. The English catalog is the source of truth and gives the keys their types;
 * other languages are added beside it and may be incomplete (a missing message falls back to English).
 *
 *   export const { useText, translator } = createMessages({ en: { 'hero.badge': 'Free to play' } });
 *   const t = useText();   // in a component
 *   t('hero.badge')
 *
 * `translator(locale)` is for code that is not a component: pure functions in `lib/` take a `t` as an argument.
 */
export function createMessages<E extends Catalog>(catalogs: { en: E } & Others<E>) {
  const byLocale = catalogs as Record<string, Partial<E> | undefined>;
  registry.push(catalogs);
  const translator =
    (locale: Locale = DEFAULT_LOCALE): Translate<E> =>
    (key, params) => {
      const template = byLocale[locale]?.[key] ?? catalogs.en[key];
      return template === undefined ? key : format(template, params, locale);
    };
  const useText = (): Translate<E> => {
    const locale = useLocale();
    return useMemo(() => translator(locale), [locale]);
  };
  return { useText, translator, catalogs };
}
