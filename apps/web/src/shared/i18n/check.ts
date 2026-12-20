import { placeholders } from './format';
import { LOCALES } from './locale';

type Catalogs = { en: Readonly<Record<string, string>> } & Partial<Record<string, Readonly<Record<string, string>>>>;

/**
 * What is wrong with a set of catalogs: a translation for a message that does not exist, one that uses different
 * placeholders from the English text (so a value would be dropped or shown raw), or a language that is not listed.
 * Missing translations are fine: they fall back to English. An empty result means the catalogs are consistent.
 */
export function problemsIn(catalogs: Catalogs): string[] {
  const problems: string[] = [];
  const { en } = catalogs;
  for (const [locale, messages] of Object.entries(catalogs)) {
    if (!(LOCALES as readonly string[]).includes(locale)) problems.push(`unknown language "${locale}"`);
    if (locale === 'en' || !messages) continue;
    for (const [key, text] of Object.entries(messages)) {
      const source = en[key];
      if (source === undefined) {
        problems.push(`${locale}: "${key}" is not an English message`);
        continue;
      }
      const want = placeholders(source).join(',');
      const got = placeholders(text).join(',');
      if (want !== got) problems.push(`${locale}: "${key}" uses {${got}} but English uses {${want}}`);
    }
  }
  return problems;
}
