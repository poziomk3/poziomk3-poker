import { describe, expect, it } from 'vitest';
import { SIZES, betMath, parseAmount, sizeTable, spr } from './formulas';

describe('betMath', () => {
  it('works out a pot-sized bet', () => {
    const m = betMath(100, 100)!;
    expect(m.betPct).toBe(1);
    expect(m.requiredEquity).toBeCloseTo(1 / 3);
    expect(m.mdf).toBeCloseTo(0.5);
    expect(m.alpha).toBeCloseTo(0.5);
    expect(m.odds).toBeCloseTo(2);
    expect(m.bluffShare).toBeCloseTo(1 / 3);
  });

  it('works out a half-pot bet', () => {
    const m = betMath(100, 50)!;
    expect(m.requiredEquity).toBeCloseTo(0.25);
    expect(m.mdf).toBeCloseTo(2 / 3);
    expect(m.alpha).toBeCloseTo(1 / 3);
    expect(m.odds).toBeCloseTo(3);
  });

  it('keeps the defender and the bluffer in balance: MDF plus alpha is always one', () => {
    for (const bet of [10, 33, 100, 250]) {
      const m = betMath(100, bet)!;
      expect(m.mdf + m.alpha).toBeCloseTo(1);
    }
  });

  it('gives nothing for a bet or pot that is not a positive number', () => {
    expect(betMath(0, 50)).toBeNull();
    expect(betMath(100, 0)).toBeNull();
    expect(betMath(-5, 10)).toBeNull();
    expect(betMath(Number.NaN, 10)).toBeNull();
    expect(betMath(100, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('spr', () => {
  it('divides the stack by the pot', () => {
    expect(spr(500, 100)).toBe(5);
    expect(spr(0, 100)).toBe(0);
  });
  it('gives nothing without a pot', () => {
    expect(spr(500, 0)).toBeNull();
    expect(spr(-1, 100)).toBeNull();
  });
});

describe('parseAmount', () => {
  it('reads plain numbers, with a comma or a point', () => {
    expect(parseAmount('100')).toBe(100);
    expect(parseAmount(' 12.5 ')).toBe(12.5);
    expect(parseAmount('12,5')).toBe(12.5);
  });
  it('gives nothing for empty, negative or unreadable text', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('-3')).toBeNull();
    expect(parseAmount('1e999')).toBeNull();
  });
});

describe('sizeTable', () => {
  it('has a row per common bet size, scaled to the pot', () => {
    const rows = sizeTable(120);
    expect(rows).toHaveLength(SIZES.length);
    const half = rows.find((r) => r.size === 0.5)!;
    expect(half.bet).toBe(60);
    expect(half.math.requiredEquity).toBeCloseTo(0.25);
  });
  it('is empty without a pot', () => {
    expect(sizeTable(0)).toEqual([]);
  });
});
