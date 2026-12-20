import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSeat, makeView } from '@/test/fixtures';
import { useGameSounds, useTurnTicks } from './useGameSounds';

const { sounds } = vi.hoisted(() => ({
  sounds: Object.fromEntries(
    ['deal', 'flip', 'allIn', 'fold', 'check', 'chips', 'turn', 'win', 'lose', 'tick'].map((k) => [k, vi.fn()]),
  ),
}));
vi.mock('@/shared/audio', () => ({ sounds }));

beforeEach(() => Object.values(sounds).forEach((f) => f.mockClear()));

describe('useGameSounds', () => {
  it('stays silent for the first view', () => {
    renderHook(() => useGameSounds(makeView()));
    expect(Object.values(sounds).every((f) => !f.mock.calls.length)).toBe(true);
  });

  it('plays the cue for what changed between two views', () => {
    const { rerender } = renderHook(({ v }) => useGameSounds(v), { initialProps: { v: makeView() } });
    const fold = { action: 'fold', amount: 0, to: 0, allIn: false } as const;
    rerender({ v: makeView({ seats: [makeSeat(0), makeSeat(1, { lastAction: fold }), null, null, null, null] }) });
    expect(sounds.fold).toHaveBeenCalledTimes(1);
  });
});

describe('useTurnTicks', () => {
  it('ticks once per second of the last five, not twice for the same second', () => {
    const view = makeView({ toAct: 0, deadline: 10_000 });
    const { rerender } = renderHook(({ now }) => useTurnTicks(view, now), { initialProps: { now: 5_500 } });
    expect(sounds.tick).toHaveBeenCalledTimes(1);
    rerender({ now: 5_800 });
    expect(sounds.tick).toHaveBeenCalledTimes(1);
    rerender({ now: 6_200 });
    expect(sounds.tick).toHaveBeenCalledTimes(2);
  });
});
