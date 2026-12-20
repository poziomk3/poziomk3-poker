/** The languages the app has text for. Add a code here, then add its catalogs next to each `en` one. */
export const LOCALES = ['en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** The best supported language for a list of preferences such as `navigator.languages`, or the default. */
export function pickLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    const found = LOCALES.find((l) => l === base);
    if (found) return found;
  }
  return DEFAULT_LOCALE;
}
