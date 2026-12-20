import { act, renderHook } from '@testing-library/react';
import { mulberry32 } from '@poker/review';
import * as solver from '@poker/solver';
import { describe, expect, it } from 'vitest';
import { type Settings, useDrill } from './useDrill';

const both: Settings = { seat: 'both', depth: 'all' };

describe('useDrill', () => {
  it('starts with a spot and an empty score', () => {
    const rng = mulberry32(1);
    const { result } = renderHook(() => useDrill(solver, both, rng));
    expect(result.current.spot.hand).toBeTruthy();
    expect(result.current.answer).toBeNull();
    expect(result.current.stats.hands).toBe(0);
    expect(result.current.chart.stack).toBe(result.current.spot.stack);
  });

  it('grades the first answer and counts it once', () => {
    const rng = mulberry32(1);
    const { result } = renderHook(() => useDrill(solver, both, rng));
    act(() => result.current.choose('act'));
    expect(result.current.answer?.choice).toBe('act');
    expect(result.current.stats.hands).toBe(1);
    act(() => result.current.choose('fold'));
    expect(result.current.answer?.choice).toBe('act');
    expect(result.current.stats.hands).toBe(1);
  });

  it('deals a new spot on next, keeping the score', () => {
    // One random source for the whole test: a new one on every render would deal the same spot again.
    const rng = mulberry32(3);
    const { result } = renderHook(() => useDrill(solver, both, rng));
    const first = result.current.spot;
    act(() => result.current.choose('fold'));
    act(() => result.current.next());
    expect(result.current.answer).toBeNull();
    expect(result.current.spot).not.toEqual(first);
    expect(result.current.stats.hands).toBe(1);
  });

  it('clears the score on reset', () => {
    const rng = mulberry32(3);
    const { result } = renderHook(() => useDrill(solver, both, rng));
    act(() => result.current.choose('act'));
    act(() => result.current.reset());
    expect(result.current.stats).toEqual({ hands: 0, correct: 0, lost: 0, streak: 0, best: 0 });
    expect(result.current.answer).toBeNull();
  });

  it('deals a new hand at once when the seat or depth changes, keeping the score', () => {
    const rng = mulberry32(6);
    const { result, rerender } = renderHook(({ s }) => useDrill(solver, s, rng), { initialProps: { s: both } });
    act(() => result.current.choose('fold'));
    expect(result.current.answer).not.toBeNull();
    rerender({ s: { seat: 'bb', depth: 'deep' } });
    expect(result.current.answer).toBeNull();
    expect(result.current.spot.role).toBe('bb');
    expect(result.current.spot.stack).toBeGreaterThanOrEqual(14);
    expect(result.current.stats.hands).toBe(1);
  });

  it('deals only the seat and depth chosen', () => {
    const rng = mulberry32(9);
    const { result } = renderHook(() => useDrill(solver, { seat: 'bb', depth: 'short' }, rng));
    for (let i = 0; i < 25; i++) {
      expect(result.current.spot.role).toBe('bb');
      expect(result.current.spot.stack).toBeLessThanOrEqual(8);
      act(() => result.current.next());
    }
  });
});
