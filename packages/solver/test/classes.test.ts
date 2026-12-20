import { describe, expect, it } from 'vitest';
import { CLASSES, N, combosOf, dealPairs, dealWeights } from '../src/classes';

const at = (name: string) => CLASSES.indexOf(name);

describe('classes', () => {
  it('has the 169 starting hands, each once', () => {
    expect(N).toBe(169);
    expect(new Set(CLASSES).size).toBe(169);
    expect(CLASSES).toContain('AA');
    expect(CLASSES).toContain('72o');
  });

  it('has 6, 4 and 12 hands for pairs, suited and offsuit classes', () => {
    expect(combosOf(at('AA'))).toHaveLength(6);
    expect(combosOf(at('AKs'))).toHaveLength(4);
    expect(combosOf(at('AKo'))).toHaveLength(12);
  });
});

describe('dealing', () => {
  it('only pairs hands that share no card', () => {
    // Each ace pair can only meet the pair made of the other two aces.
    expect(dealPairs(at('AA'), at('AA'))).toHaveLength(6);
    expect(dealPairs(at('AA'), at('KK'))).toHaveLength(36);
    for (const [x, y] of dealPairs(at('AKs'), at('AQs'))) expect(new Set([...x, ...y]).size).toBe(4);
  });

  it('covers every way to deal two players, once', () => {
    const w = dealWeights();
    let total = 0;
    for (const x of w) total += x;
    // 1,326 hands for the first player, then C(50,2) = 1,225 for the second.
    expect(total).toBe(1326 * 1225);
  });

  it('is the same from either seat', () => {
    const w = dealWeights();
    for (let a = 0; a < N; a += 7) for (let b = 0; b < N; b += 11) expect(w[a * N + b]).toBe(w[b * N + a]);
  });
});
