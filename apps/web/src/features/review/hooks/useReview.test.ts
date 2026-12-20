import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeView } from '@/test/fixtures';
import { useReview } from './useReview';

const ready = (handNumber: number) => makeView({ handNumber, reviewReady: true });

describe('useReview', () => {
  it('asks the server for the review once per hand when it is ready', () => {
    const send = vi.fn();
    const { rerender } = renderHook(({ v }) => useReview(v, true, send, null, true), { initialProps: { v: ready(1) } });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ t: 'review' });
    rerender({ v: ready(1) });
    expect(send).toHaveBeenCalledTimes(1);
    rerender({ v: ready(2) });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('does not ask while switched off, disconnected or before the hand is over', () => {
    const send = vi.fn();
    renderHook(() => useReview(ready(1), true, send, null, false));
    renderHook(() => useReview(ready(1), false, send, null, true));
    renderHook(() => useReview(makeView({ reviewReady: false }), true, send, null, true));
    expect(send).not.toHaveBeenCalled();
  });

  it('reports a pending review until the result for this hand exists', () => {
    const { result } = renderHook(() => useReview(ready(1), true, vi.fn(), null, true));
    expect(result.current.pending).toBe(true);
    expect(result.current.result).toBeNull();
    expect(result.current.open).toBe(false);
  });

  it('survives data it cannot review (for example joining mid-hand)', async () => {
    vi.useFakeTimers();
    const data = { number: 1, heroSeat: 0, names: ['A', 'B'], events: [] };
    const { result } = renderHook(() => useReview(ready(1), true, vi.fn(), data, true));
    await vi.advanceTimersByTimeAsync(100);
    expect(result.current.result).toBeNull();
    vi.useRealTimers();
  });
});
