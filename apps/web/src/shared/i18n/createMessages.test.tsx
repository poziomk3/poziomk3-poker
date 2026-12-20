import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from './I18nProvider';
import { createMessages } from './createMessages';
import { problemsIn } from './check';
import { DEFAULT_LOCALE, pickLocale } from './locale';

const { useText, translator } = createMessages({
  en: { greet: 'Hello {name}', cards: '{n, plural, one {# card} other {# cards}}', 'only.en': 'Only English' },
});

function Probe() {
  const t = useText();
  return <p>{t('greet', { name: 'Ann' })}</p>;
}

describe('createMessages', () => {
  it('translates with a hook in a component, with no provider needed', () => {
    render(<Probe />);
    expect(screen.getByText('Hello Ann')).toBeInTheDocument();
  });

  it('translates outside a component with a translator, for pure code', () => {
    const t = translator();
    expect(t('greet', { name: 'Bob' })).toBe('Hello Bob');
    expect(t('cards', { n: 2 })).toBe('2 cards');
  });

  it('works under a provider, and tells the browser the page language', () => {
    render(
      <I18nProvider locale="en">
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText('Hello Ann')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
  });

  it('shows the key itself for a message that does not exist, rather than nothing', () => {
    const t = translator() as (k: string) => string;
    expect(t('nope')).toBe('nope');
  });
});

describe('pickLocale', () => {
  it('takes the first supported language from the browser list, whatever the region', () => {
    expect(pickLocale(['en-GB', 'pl'])).toBe('en');
    expect(pickLocale(['EN'])).toBe('en');
  });

  it('falls back to the default for languages we have no text for, or no list at all', () => {
    expect(pickLocale(['xx-YY'])).toBe(DEFAULT_LOCALE);
    expect(pickLocale([])).toBe(DEFAULT_LOCALE);
  });
});

describe('problemsIn', () => {
  const en = { a: 'Hello {name}', b: '{n, plural, one {# card} other {# cards}}', c: 'Plain' };

  it('finds nothing wrong with English alone', () => {
    expect(problemsIn({ en })).toEqual([]);
  });

  it('reports a language the app does not list', () => {
    expect(problemsIn({ en, de: {} } as never)).toContain('unknown language "de"');
  });

  it('reports a message that does not exist in English, and placeholders that disagree', () => {
    const out = problemsIn({ en, pl: { a: 'Cześć', zzz: 'x', c: 'Zwykły' } } as never);
    expect(out).toContain('pl: "a" uses {} but English uses {name}');
    expect(out).toContain('pl: "zzz" is not an English message');
    expect(out.some((p) => p.includes('"c"'))).toBe(false);
  });
});
