import { describe, expect, it } from 'vitest';
import { format, placeholders } from './format';

describe('format', () => {
  it('leaves plain text alone, including apostrophes and a lone # or comma', () => {
    expect(format("Hold'em, no setup. Table #1")).toBe("Hold'em, no setup. Table #1");
  });

  it('fills in named values, numbers included', () => {
    expect(format('Hello {name}, you have {n} chips', { name: 'Ann', n: 1990 })).toBe('Hello Ann, you have 1990 chips');
    expect(format('{a}{b}', { a: 1, b: 'x' })).toBe('1x');
  });

  it('leaves a placeholder with no value as written, so the mistake is visible', () => {
    expect(format('Hi {name}')).toBe('Hi {name}');
    expect(format('{n, plural, one {# card} other {# cards}}')).toBe('{n}');
  });

  it('writes numbers the way the language groups them, only when asked to', () => {
    expect(format('{n, number} chips', { n: 1234567 })).toBe('1,234,567 chips');
    expect(format('{n, number} chips', { n: 1234567 }, 'de')).toBe('1.234.567 chips');
    expect(format('{n} chips', { n: 1234567 })).toBe('1234567 chips');
    expect(format('{n, number}')).toBe('{n}');
  });

  it('chooses the plural form for the language and writes the number in place of #', () => {
    const t = '{count, plural, =0 {No cards} one {# card} other {# cards}}';
    expect(format(t, { count: 0 })).toBe('No cards');
    expect(format(t, { count: 1 })).toBe('1 card');
    expect(format(t, { count: 5 })).toBe('5 cards');
    expect(format(t, { count: 1234 })).toBe('1,234 cards');
  });

  it('uses the plural rules of the language, which can have more forms than English', () => {
    const t = '{n, plural, one {# karta} few {# karty} many {# kart} other {# karty}}';
    expect(format(t, { n: 1 }, 'pl')).toBe('1 karta');
    expect(format(t, { n: 3 }, 'pl')).toBe('3 karty');
    expect(format(t, { n: 5 }, 'pl')).toBe('5 kart');
  });

  it('selects a branch by value, falling back to other', () => {
    const t = '{role, select, host {Host} guest {Guest} other {Player}}';
    expect(format(t, { role: 'host' })).toBe('Host');
    expect(format(t, { role: 'guest' })).toBe('Guest');
    expect(format(t, { role: 'spectator' })).toBe('Player');
  });

  it('allows values and nested choices inside a branch', () => {
    const t =
      '{n, plural, one {{name} has # chip} other {{name} has # chips ({kind, select, big {a lot} other {few}})}}';
    expect(format(t, { n: 1, name: 'Ann', kind: 'big' })).toBe('Ann has 1 chip');
    expect(format(t, { n: 40, name: 'Bob', kind: 'big' })).toBe('Bob has 40 chips (a lot)');
  });

  it('escapes: two apostrophes make one, and quoted braces are text', () => {
    expect(format("It''s {name}", { name: 'ok' })).toBe("It's ok");
    expect(format("Use '{'braces'}' here")).toBe('Use {braces} here');
    expect(format("it's fine")).toBe("it's fine");
  });

  it('rejects a broken message rather than showing nonsense', () => {
    expect(() => format('{n, plural, one {# card}}', { n: 1 })).toThrow(/other/);
    expect(() => format('{n, bogus, other {x}}', { n: 1 })).toThrow(/bad message/);
    expect(() => format('{n, plural, one {# card', { n: 1 })).toThrow();
  });
});

describe('placeholders', () => {
  it('lists every name a message uses, once, sorted', () => {
    expect(placeholders('Hi {name}, {name}! {n, plural, one {# of {total}} other {# of {total}}} {x, number}')).toEqual(
      ['n', 'name', 'total', 'x'],
    );
    expect(placeholders('No placeholders')).toEqual([]);
  });
});
