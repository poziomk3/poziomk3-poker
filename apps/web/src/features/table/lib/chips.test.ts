import { describe, expect, it } from 'vitest';
import { breakdown } from './chips';

describe('breakdown', () => {
  it('draws nothing for no chips', () => {
    expect(breakdown(0)).toEqual([]);
    expect(breakdown(-5)).toEqual([]);
  });

  it('splits an amount greedily into denominations', () => {
    const cols = breakdown(130);
    expect(cols.map((c) => [c.v, c.count])).toEqual([
      [100, 1],
      [25, 1],
      [5, 1],
    ]);
  });

  it('ignores fractions', () => {
    expect(breakdown(2.9).map((c) => [c.v, c.count])).toEqual([[1, 2]]);
  });

  it('caps a column at 8 chips and a pile at 4 columns so huge pots stay tidy', () => {
    expect(breakdown(25_000 * 20)[0]).toMatchObject({ v: 25000, count: 8 });
    const many = breakdown(25000 + 5000 + 1000 + 500 + 100 + 25 + 5 + 1);
    expect(many).toHaveLength(4);
    expect(many.map((c) => c.v)).toEqual([25000, 5000, 1000, 500]);
  });
});
