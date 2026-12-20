import { describe, expect, it } from 'vitest';
import { allClasses, classesToCombos, formatRange, parseRange, topPercentClasses } from '../src';

const names = (text: string) => [...parseRange(text).classes].sort();

describe('parseRange', () => {
  it('reads single hands, with a kind or without', () => {
    expect(names('AA')).toEqual(['AA']);
    expect(names('AKs')).toEqual(['AKs']);
    expect(names('AKo')).toEqual(['AKo']);
    expect(names('AK')).toEqual(['AKo', 'AKs']);
  });

  it('is relaxed about case, spaces, commas and the order of the two ranks', () => {
    expect(names('aks, qq  jto')).toEqual(['JTo', 'QQ', 'AKs'].sort());
    expect(names('KAs')).toEqual(['AKs']);
  });

  it('reads plus for pairs and for hands that share a top card', () => {
    expect(names('QQ+')).toEqual(['AA', 'KK', 'QQ']);
    expect(names('ATs+')).toEqual(['AJs', 'AKs', 'AQs', 'ATs'].sort());
    expect(names('KJo+')).toEqual(['KJo', 'KQo']);
    expect(names('T9s+')).toEqual(['T9s']);
  });

  it('reads dashes between pairs, equal top cards and equal gaps', () => {
    expect(names('99-77')).toEqual(['77', '88', '99']);
    expect(names('A5s-A2s')).toEqual(['A2s', 'A3s', 'A4s', 'A5s']);
    expect(names('A2s-A5s')).toEqual(['A2s', 'A3s', 'A4s', 'A5s']);
    expect(names('76s-54s')).toEqual(['54s', '65s', '76s']);
    expect(names('AT-A8')).toEqual(['A8o', 'A8s', 'A9o', 'A9s', 'ATo', 'ATs']);
  });

  it('reports the pieces it cannot read and still keeps the rest', () => {
    const r = parseRange('AA, XYZ, KK+-QQ, AAs, A5s-K2s, 77-');
    expect([...r.classes]).toEqual(['AA']);
    expect(r.invalid).toEqual(['XYZ', 'KK+-QQ', 'AAs', 'A5s-K2s', '77-']);
  });

  it('is empty for empty text', () => {
    expect(parseRange('  ').classes.size).toBe(0);
    expect(parseRange('').invalid).toEqual([]);
  });
});

describe('formatRange', () => {
  it('writes short notation', () => {
    expect(formatRange(parseRange('AA KK QQ').classes)).toBe('QQ+');
    expect(formatRange(parseRange('88 77 66').classes)).toBe('88-66');
    expect(formatRange(parseRange('ATs AJs AQs AKs').classes)).toBe('ATs+');
    expect(formatRange(parseRange('A5s A4s A3s A2s').classes)).toBe('A5s-A2s');
    expect(formatRange(parseRange('KJo').classes)).toBe('KJo');
  });

  it('drops the s or o when both kinds are in', () => {
    expect(formatRange(parseRange('AKs AKo').classes)).toBe('AK');
    expect(formatRange(parseRange('ATs+ ATo+').classes)).toBe('AT+');
    expect(formatRange(parseRange('ATs+ AJo').classes)).toBe('ATs+, AJo');
  });

  it('writes pairs first and then by top card', () => {
    expect(formatRange(parseRange('KQs, 22, AKs').classes)).toBe('22, AKs, KQs');
  });

  it('is empty for no hands', () => {
    expect(formatRange([])).toBe('');
  });

  it('writes the whole grid as every pair and every hand', () => {
    const text = formatRange(allClasses());
    expect(text).toBe('22+, A2+, K2+, Q2+, J2+, T2+, 92+, 82+, 72+, 62+, 52+, 42+, 32');
    expect(parseRange(text).classes.size).toBe(169);
  });

  it('reads back exactly what it wrote, for any choice of hands', () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const all = allClasses();
    for (let round = 0; round < 200; round++) {
      const chosen = new Set(all.filter(() => rnd() < rnd()));
      const back = parseRange(formatRange(chosen));
      expect(back.invalid).toEqual([]);
      expect([...back.classes].sort()).toEqual([...chosen].sort());
    }
  });
});

describe('classesToCombos and topPercentClasses', () => {
  it('counts 6, 4 and 12 combos for pairs, suited and offsuit hands', () => {
    expect(classesToCombos(['AA'])).toHaveLength(6);
    expect(classesToCombos(['AKs'])).toHaveLength(4);
    expect(classesToCombos(['AKo'])).toHaveLength(12);
    expect(classesToCombos(['AA', 'AKs', 'AKo'])).toHaveLength(22);
  });

  it('takes the strongest hands first', () => {
    const top = topPercentClasses(5);
    expect(top[0]).toBe('AA');
    expect(top).toContain('KK');
    expect(top).not.toContain('72o');
    expect(topPercentClasses(100)).toHaveLength(169);
  });

  it('gives roughly the share asked for', () => {
    const combos = classesToCombos(topPercentClasses(20)).length;
    expect(combos / 1326).toBeGreaterThan(0.18);
    expect(combos / 1326).toBeLessThan(0.23);
  });
});
