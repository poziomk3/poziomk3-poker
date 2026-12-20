import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeView } from '@/test/fixtures';
import { TOAST_MS, useReview } from './useReview';

vi.mock('@poker/review', () => ({
  reviewHand: () => ({
    hole: ['As', 'Kd'],
    decisions: [],
    showdown: null,
    summary: { good: 1, close: 0, mistake: 0, info: 0 },
  }),
}));

const data = { number: 1, heroSeat: 0, names: ['A', 'B'], events: [] };
const view = makeView({ handNumber: 1, reviewReady: true });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function ready(enabled = true) {
  const hook = renderHook(({ on }) => useReview(view, true, vi.fn(), data, on), { initialProps: { on: enabled } });
  await act(async () => void (await vi.advanceTimersByTimeAsync(100)));
  return hook;
}

describe('useReview popup', () => {
  it('shows a popup when the review is ready, and does not open the side panel by itself', async () => {
    const { result } = await ready();
    expect(result.current.result?.number).toBe(1);
    expect(result.current.toast).toBe(true);
    expect(result.current.open).toBe(false);
  });

  it("opening the panel takes the popup's place", async () => {
    const { result } = await ready();
    act(() => result.current.setOpen(true));
    expect(result.current.open).toBe(true);
    expect(result.current.toast).toBe(false);
  });

  it('can be dismissed', async () => {
    const { result } = await ready();
    act(() => result.current.dismissToast());
    expect(result.current.toast).toBe(false);
    expect(result.current.result).not.toBeNull();
  });

  it('goes away by itself after a while', async () => {
    const { result } = await ready();
    await act(async () => void (await vi.advanceTimersByTimeAsync(TOAST_MS + 100)));
    expect(result.current.toast).toBe(false);
  });

  it('is hidden when the review is switched off', async () => {
    const { result, rerender } = await ready();
    rerender({ on: false });
    expect(result.current.toast).toBe(false);
  });
});
