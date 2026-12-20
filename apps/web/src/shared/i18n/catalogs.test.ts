import { describe, expect, it } from 'vitest';
import { allCatalogs } from './createMessages';
import { problemsIn } from './check';
import { format, placeholders } from './format';

// Loading every messages.ts is what registers its catalog.
import.meta.glob('../../**/messages.ts', { eager: true });

describe('every catalog in the app', () => {
  const catalogs = allCatalogs();

  it('is found: one for each part of the app that has words', () => {
    expect(catalogs.length).toBeGreaterThanOrEqual(10);
  });

  it('has only messages that parse, so a typo in a placeholder fails here and not on a user screen', () => {
    for (const { en } of catalogs) {
      for (const [key, text] of Object.entries(en)) {
        expect(() => format(text, Object.fromEntries(placeholders(text).map((n) => [n, 1]))), key).not.toThrow();
      }
    }
  });

  it('agrees with itself: translations only exist for real messages and use the same placeholders', () => {
    for (const catalog of catalogs) expect(problemsIn(catalog)).toEqual([]);
  });

  it('has no empty message', () => {
    for (const { en } of catalogs) for (const [key, text] of Object.entries(en)) expect(text.trim(), key).not.toBe('');
  });
});
