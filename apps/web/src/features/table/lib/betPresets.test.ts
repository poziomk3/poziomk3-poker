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
const labels = (i: PresetInput) => betPresets(i).map((p) => p.label);
const amount = (i: PresetInput, label: string) => betPresets(i).find((p) => p.label === label)?.to;

describe('betPresets', () => {
  it('opens preflop in big blinds', () => {
    expect(labels(base)).toEqual(['2x', '2.5x', '3x', '4x', 'Pot', 'All-in']);
    expect(amount(base, '3x')).toBe(60);
    expect(amount(base, '4x')).toBe(80);
  });

  it('merges sizes that land on the same amount, keeping the more specific label', () => {
    // 2x of a 20 big blind is the 40 minimum: one button, labelled "2x" rather than "Min".
    expect(labels(base)).not.toContain('Min');
    expect(amount(base, '2x')).toBe(40);
    expect(betPresets(base).filter((p) => p.to === 40)).toHaveLength(1);
  });

  it('keeps 3x when it happens to equal the pot (small blind opening)', () => {
    // Heads-up on the button: 10 posted, 20 to call, pot 30. Pot-sized is 60, the same as 3x.
    const sb: PresetInput = { ...base, myBet: 10, callAmount: 10, pot: 30 };
    expect(amount(sb, 'Pot')).toBeUndefined();
    expect(labels(sb)).toEqual(['2x', '2.5x', '3x', '4x', 'All-in']);
    expect(amount(sb, '3x')).toBe(60);
  });

  it('uses pot fractions on an unopened postflop street', () => {
    const flop: PresetInput = { ...base, street: 'flop', maxBet: 0, callAmount: 0, pot: 120, minRaiseTo: 20 };
    expect(labels(flop)).toEqual(['Min', '⅓ Pot', '½ Pot', '⅔ Pot', '¾ Pot', 'Pot', 'All-in']);
    expect(amount(flop, '½ Pot')).toBe(60);
    expect(amount(flop, 'Pot')).toBe(120);
  });

  it('uses multiples of the bet when facing a raise', () => {
    const facing: PresetInput = { ...base, street: 'flop', maxBet: 100, callAmount: 100, pot: 300, minRaiseTo: 200 };
    // 3x the bet and half the pot are both 300: the later, pot-based label wins.
    expect(labels(facing)).toEqual(['Min', '2.5x', '4x', '½ Pot', 'Pot', 'All-in']);
    expect(amount(facing, '2.5x')).toBe(250);
    expect(amount(facing, '½ Pot')).toBe(300);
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
    expect(betPresets(short).filter((p) => p.to === 50)).toEqual([{ label: 'All-in', to: 50 }]);
  });
});
