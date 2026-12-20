import { describe, expect, it } from 'vitest';
import { comboCount, shareOfAllHands, signed, verdict } from './pushFold';

describe('comboCount', () => {
  it('is 6, 4 or 12 hands', () => {
    expect(comboCount('AA')).toBe(6);
    expect(comboCount('AKs')).toBe(4);
    expect(comboCount('AKo')).toBe(12);
  });
});

describe('shareOfAllHands', () => {
  it('counts each hand by how many ways it can be dealt', () => {
    expect(shareOfAllHands(['AA', 'AKs', 'AKo'], [1, 1, 1])).toBeCloseTo(22 / 1326);
    expect(shareOfAllHands(['AA', 'AKs'], [0.5, 0])).toBeCloseTo(3 / 1326);
  });
  it('is everything when every hand is always played', () => {
    const all = ['AA', 'KK', 'AKs', 'AKo'];
    expect(shareOfAllHands(all, [1, 1, 1, 1])).toBeCloseTo(28 / 1326);
    expect(shareOfAllHands([], [])).toBe(0);
  });
});

describe('signed', () => {
  it('writes a sign and at most two decimals', () => {
    expect(signed(0.5234)).toBe('+0.52');
    expect(signed(-0.326)).toBe('-0.33');
    expect(signed(2)).toBe('+2');
    expect(signed(0)).toBe('0');
    expect(signed(-0.001)).toBe('0');
  });
});

describe('verdict', () => {
  it('says always, never or mixed', () => {
    expect(verdict(1)).toBe('always');
    expect(verdict(0.995)).toBe('always');
    expect(verdict(0)).toBe('never');
    expect(verdict(0.004)).toBe('never');
    expect(verdict(0.5)).toBe('mixed');
  });
});
