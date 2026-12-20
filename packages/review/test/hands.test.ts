import { describe, expect, it } from 'vitest';
import { allClasses, classOfIds, combosOfClass, comboCount } from '../src/hands';

describe('starting-hand classes', () => {
  it('has all 169, each once, with the pairs, suited and offsuit forms', () => {
    const all = allClasses();
    expect(all).toHaveLength(169);
    expect(new Set(all).size).toBe(169);
    expect(all.filter((c) => c.length === 2)).toHaveLength(13);
    expect(all.filter((c) => c.endsWith('s'))).toHaveLength(78);
    expect(all.filter((c) => c.endsWith('o'))).toHaveLength(78);
    expect(all).toEqual(expect.arrayContaining(['AA', 'AKs', 'AKo', '22', '32s', '32o']));
  });

  it('counts 6 combos for a pair, 4 suited and 12 offsuit, 1326 in total', () => {
    expect(comboCount('AA')).toBe(6);
    expect(comboCount('AKs')).toBe(4);
    expect(comboCount('AKo')).toBe(12);
    expect(allClasses().reduce((sum, c) => sum + comboCount(c), 0)).toBe(1326);
  });

  it('lists exactly the combos of a class, and each one maps back to that class', () => {
    for (const cls of ['AA', '72o', 'T9s', 'KQo', '22']) {
      const combos = combosOfClass(cls);
      expect(combos).toHaveLength(comboCount(cls));
      expect(new Set(combos.map((c) => c.join('-'))).size).toBe(combos.length);
      for (const [a, b] of combos) expect(classOfIds(a, b)).toBe(cls);
    }
  });

  it('names a hand the same whichever card comes first', () => {
    // card id = rank * 4 + suit; rank 12 = ace, 11 = king
    const ace = 12 * 4;
    const king = 11 * 4;
    expect(classOfIds(ace, king)).toBe('AKs');
    expect(classOfIds(king, ace)).toBe('AKs');
    expect(classOfIds(ace, king + 1)).toBe('AKo');
    expect(classOfIds(ace, ace + 1)).toBe('AA');
  });
});
