import { describe, expect, it } from 'vitest';
import { POT_PILE, breakdown } from './chips';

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

  it('draws the pot as a bigger pile than a bet', () => {
    // 4,000 in mixed chips: a bet shows at most 4 columns of 8, the pot up to 6 columns of 12.
    const amount = 25000 + 5000 + 1000 + 500 + 100 + 25;
    expect(breakdown(amount)).toHaveLength(4);
    expect(breakdown(amount, POT_PILE)).toHaveLength(6);
    expect(Math.max(...breakdown(1500, POT_PILE).map((c) => c.count))).toBeLessThanOrEqual(12);
    // Nine chips of the same value: the pot pile draws them all, a bet stops at eight.
    expect(breakdown(9 * 25000, POT_PILE)[0]?.count).toBe(9);
    expect(breakdown(9 * 25000)[0]?.count).toBe(8);
  });
});
