import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TableView } from '@poker/table';
import { makeSeat, makeView } from '@/test/fixtures';
import { ACTION_GAP_MS } from '../lib/pacing';
import { usePacedView } from './usePacedView';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const bobActs = (action: 'fold' | 'call' | 'check', handNumber = 1): TableView =>
  makeView({
    handNumber,
    seats: [
      makeSeat(0),
      makeSeat(1, { lastAction: { action, amount: 20, to: 20, allIn: false } }),
      null,
      null,
      null,
      null,
    ],
  });
const carolActs = (): TableView =>
  makeView({
    seats: [
      makeSeat(0),
      makeSeat(1, { lastAction: { action: 'call', amount: 20, to: 20, allIn: false } }),
      makeSeat(2, { lastAction: { action: 'fold', amount: 0, to: 0, allIn: false } }),
      null,
      null,
      null,
    ],
  });

function setup(initial: TableView | null) {
  return renderHook(({ view }) => usePacedView(view), { initialProps: { view: initial } });
}

describe('usePacedView', () => {
  it('shows the first view at once', () => {
    const first = makeView();
    expect(setup(first).result.current).toBe(first);
  });

  it('holds an opponent action back until the gap has passed', () => {
    const idle = makeView();
    const fold = bobActs('fold');
    const { result, rerender } = setup(idle);
    rerender({ view: fold });
    expect(result.current).toBe(idle);
    act(() => void vi.advanceTimersByTime(ACTION_GAP_MS - 1));
    expect(result.current).toBe(idle);
    act(() => void vi.advanceTimersByTime(2));
    expect(result.current).toBe(fold);
  });

  it('spaces out a burst of actions one gap apart, in order', () => {
    const idle = makeView();
    const a = bobActs('call');
    const b = carolActs();
    const { result, rerender } = setup(idle);
    rerender({ view: a });
    rerender({ view: b });
    expect(result.current).toBe(idle);
    act(() => void vi.advanceTimersByTime(ACTION_GAP_MS));
    expect(result.current).toBe(a);
    act(() => void vi.advanceTimersByTime(ACTION_GAP_MS - 1));
    expect(result.current).toBe(a);
    act(() => void vi.advanceTimersByTime(2));
    expect(result.current).toBe(b);
  });

  it('shows your own action immediately', () => {
    const mine = makeView({
      seats: [
        makeSeat(0, { lastAction: { action: 'call', amount: 20, to: 20, allIn: false } }),
        makeSeat(1),
        null,
        null,
        null,
        null,
      ],
    });
    const { result, rerender } = setup(makeView());
    rerender({ view: mine });
    expect(result.current).toBe(mine);
  });

  it('shows a new hand at once', () => {
    const next = makeView({ handNumber: 2 });
    const { result, rerender } = setup(bobActs('call'));
    rerender({ view: next });
    expect(result.current).toBe(next);
  });

  it('skips ahead instead of replaying a long backlog', () => {
    const { result, rerender } = setup(makeView());
    const latest = bobActs('fold');
    for (let i = 0; i < 5; i++) rerender({ view: i === 4 ? latest : bobActs(i % 2 ? 'call' : 'check') });
    expect(result.current).toBe(latest);
  });

  it('forgets everything when the table is left', () => {
    const { result, rerender } = setup(makeView());
    rerender({ view: bobActs('fold') });
    rerender({ view: null });
    expect(result.current).toBeNull();
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBeNull();
  });
});
