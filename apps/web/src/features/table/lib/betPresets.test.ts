import { describe, expect, it } from 'vitest';
import { type PresetInput, betPresets } from './betPresets';

const base: PresetInput = {
  minRaiseTo: 40,
  maxRaiseTo: 1000,
  callAmount: 20,
  maxBet: 20,
  myBet: 0,
  pot: 30,
  street: 'preflop',
  bigBlind: 20,
};
const ids = (i: PresetInput) => betPresets(i).map((p) => p.id);
const amount = (i: PresetInput, id: string) => betPresets(i).find((p) => p.id === id)?.to;

describe('betPresets', () => {
  it('opens preflop in big blinds', () => {
    expect(ids(base)).toEqual(['x2', 'x2.5', 'x3', 'x4', 'pot', 'allin']);
    expect(amount(base, 'x3')).toBe(60);
    expect(amount(base, 'x4')).toBe(80);
  });

  it('merges sizes that land on the same amount, keeping the more specific label', () => {
    // 2x of a 20 big blind is the 40 minimum: one button, labelled "2x" rather than "Min".
    expect(ids(base)).not.toContain('min');
    expect(amount(base, 'x2')).toBe(40);
    expect(betPresets(base).filter((p) => p.to === 40)).toHaveLength(1);
  });

  it('keeps 3x when it happens to equal the pot (small blind opening)', () => {
    // Heads-up on the button: 10 posted, 20 to call, pot 30. Pot-sized is 60, the same as 3x.
    const sb: PresetInput = { ...base, myBet: 10, callAmount: 10, pot: 30 };
    expect(amount(sb, 'pot')).toBeUndefined();
    expect(ids(sb)).toEqual(['x2', 'x2.5', 'x3', 'x4', 'allin']);
    expect(amount(sb, 'x3')).toBe(60);
  });

  it('uses pot fractions on an unopened postflop street', () => {
    const flop: PresetInput = { ...base, street: 'flop', maxBet: 0, callAmount: 0, pot: 120, minRaiseTo: 20 };
    expect(ids(flop)).toEqual(['min', 'third', 'half', 'twoThirds', 'threeQuarters', 'pot', 'allin']);
    expect(amount(flop, 'half')).toBe(60);
    expect(amount(flop, 'pot')).toBe(120);
  });

  it('uses multiples of the bet when facing a raise', () => {
    const facing: PresetInput = { ...base, street: 'flop', maxBet: 100, callAmount: 100, pot: 300, minRaiseTo: 200 };
    // 3x the bet and half the pot are both 300: the later, pot-based label wins.
    expect(ids(facing)).toEqual(['min', 'x2.5', 'x4', 'half', 'pot', 'allin']);
    expect(amount(facing, 'x2.5')).toBe(250);
    expect(amount(facing, 'half')).toBe(300);
  });

  it('never goes below the minimum or above the stack', () => {
    const short: PresetInput = {
      ...base,
      street: 'flop',
      maxBet: 0,
      callAmount: 0,
      pot: 120,
      minRaiseTo: 20,
      maxRaiseTo: 50,
    };
    for (const p of betPresets(short)) {
      expect(p.to).toBeGreaterThanOrEqual(20);
      expect(p.to).toBeLessThanOrEqual(50);
    }
    // Everything above 50 collapses into the single all-in button.
    expect(betPresets(short).filter((p) => p.to === 50)).toEqual([{ id: 'allin', to: 50 }]);
  });
});
