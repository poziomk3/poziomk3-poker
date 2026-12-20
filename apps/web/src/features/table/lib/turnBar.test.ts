import { describe, expect, it } from 'vitest';
import { barScale } from './turnBar';

describe('barScale', () => {
  it('is full at the start, half in the middle and empty at the end', () => {
    expect(barScale(30_000, 30_000)).toBe(1);
    expect(barScale(15_000, 30_000)).toBe(0.5);
    expect(barScale(0, 30_000)).toBe(0);
  });

  it('never leaves the range', () => {
    expect(barScale(40_000, 30_000)).toBe(1);
    expect(barScale(-5, 30_000)).toBe(0);
    expect(barScale(10, 0)).toBe(0);
  });
});
