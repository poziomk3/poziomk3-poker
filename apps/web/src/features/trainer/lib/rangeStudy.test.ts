import * as solver from '@poker/solver';
import { describe, expect, it } from 'vitest';
import { SCENARIOS, alwaysRange, mixedHands, shareOf, spotFor } from './rangeStudy';

describe('spotFor', () => {
  it('lists fold and push for the small blind, with the half blind as the price of folding', () => {
    const spot = spotFor(solver, 'hu-sb', 10);
    const aa = spot.classes.indexOf('AA');
    expect(spot.freq).toHaveLength(2);
    expect(spot.freq[0]![aa]).toBeCloseTo(0, 2);
    expect(spot.freq[1]![aa]).toBeCloseTo(1, 2);
    expect(spot.ev[0]![aa]).toBe(-0.5);
    expect(spot.ev[1]![aa]).toBeGreaterThan(1);
  });

  it('lists fold and call for the big blind, with the whole blind as the price of folding', () => {
    const spot = spotFor(solver, 'hu-bb', 10);
    const seven = spot.classes.indexOf('72o');
    expect(spot.freq[1]![seven]).toBeLessThan(0.01);
    expect(spot.ev[0]![seven]).toBe(-1);
  });

  it('makes fold and the other action add up to one for every hand', () => {
    for (const id of ['hu-sb', 'hu-bb'] as const) {
      const spot = spotFor(solver, id, 7.5);
      spot.classes.forEach((_, h) => expect(spot.freq[0]![h]! + spot.freq[1]![h]!).toBeCloseTo(1, 9));
    }
  });

  it('uses the nearest stack there is', () => {
    expect(spotFor(solver, 'hu-sb', 999).freq[1]).toEqual(spotFor(solver, 'hu-sb', 20).freq[1]);
  });

  it('has one action list per scenario, folding first', () => {
    for (const s of SCENARIOS) expect(s.actions[0]!.id).toBe('fold');
  });
});

describe('the range of an action', () => {
  const spot = spotFor(solver, 'hu-sb', 10);

  it('gives the share of all hands, as the push/fold page does', () => {
    const share = shareOf(spot, 1);
    expect(share).toBeGreaterThan(0.55);
    expect(share).toBeLessThan(0.62);
    expect(shareOf(spot, 0) + share).toBeCloseTo(1, 9);
  });

  it('writes the hands that always push as range notation', () => {
    const text = alwaysRange(spot, 1);
    // At ten big blinds every pair and every ace is pushed, suited or not, which is written without s or o.
    expect(text).toMatch(/^22\+, A2\+/);
    expect(text).not.toContain('72o');
  });

  it('lists the hands that only sometimes push, with their share', () => {
    const big = spotFor(solver, 'hu-bb', 10);
    const mixed = mixedHands(big, 1);
    expect(mixed.length).toBeGreaterThan(0);
    for (const m of mixed) {
      expect(m.share).toBeGreaterThan(0.01);
      expect(m.share).toBeLessThan(0.99);
    }
  });

  it('writes nothing for a range that is empty', () => {
    const empty = {
      classes: ['AA', 'KK'],
      freq: [
        [1, 1],
        [0, 0],
      ],
      ev: [
        [0, 0],
        [0, 0],
      ],
    };
    expect(alwaysRange(empty, 1)).toBe('');
    expect(mixedHands(empty, 1)).toEqual([]);
  });
});
