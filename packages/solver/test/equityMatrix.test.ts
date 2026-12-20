import { mulberry32 } from '@poker/review';
import { describe, expect, it, vi } from 'vitest';
import { CLASSES, N } from '../src/classes';
import { classEquity, estimateMatrix } from '../src/equityMatrix';

const at = (name: string) => CLASSES.indexOf(name);

describe('classEquity', () => {
  it('matches the well-known all-in numbers', () => {
    const rng = mulberry32(3);
    const aaVsKk = classEquity(at('AA'), at('KK'), 20000, rng);
    expect(aaVsKk).toBeGreaterThan(0.8);
    expect(aaVsKk).toBeLessThan(0.84);
    const aksVsQq = classEquity(at('AKs'), at('QQ'), 20000, rng);
    expect(aksVsQq).toBeGreaterThan(0.44);
    expect(aksVsQq).toBeLessThan(0.49);
    const worstVsAa = classEquity(at('72o'), at('AA'), 20000, rng);
    expect(worstVsAa).toBeGreaterThan(0.1);
    expect(worstVsAa).toBeLessThan(0.14);
  });

  it('gives a pair against itself half the pot', () => {
    const e = classEquity(at('QQ'), at('QQ'), 20000, mulberry32(5));
    expect(e).toBeGreaterThan(0.48);
    expect(e).toBeLessThan(0.52);
  });
});

describe('estimateMatrix', () => {
  it('is a table where each pair of hands splits the pot', () => {
    const onRow = vi.fn();
    const m = estimateMatrix(2, mulberry32(1), onRow);
    expect(onRow).toHaveBeenCalledTimes(N);
    for (let a = 0; a < N; a += 5) {
      expect(m[a * N + a]).toBe(0.5);
      for (let b = 0; b < N; b += 9) {
        expect(m[a * N + b]! + m[b * N + a]!).toBeCloseTo(1, 5);
        expect(m[a * N + b]).toBeGreaterThanOrEqual(0);
        expect(m[a * N + b]).toBeLessThanOrEqual(1);
      }
    }
  });
});
