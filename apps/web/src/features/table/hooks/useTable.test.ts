import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeWebSocket } from '@/test/fakeWebSocket';
import { makeView } from '@/test/fixtures';
import { EMOTE_SHOW_MS } from '../lib/emotes';
import { useNow, useTable } from './useTable';

beforeEach(() => {
  vi.useFakeTimers();
  FakeWebSocket.install();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useTable', () => {
  it('connects to the table socket and reports when it is open', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    expect(FakeWebSocket.last.url).toMatch(/^wss?:\/\/[^/]+\/api\/tables\/ABCDEF\/ws$/);
    expect(result.current.connected).toBe(false);
    act(() => FakeWebSocket.last.open());
    expect(result.current.connected).toBe(true);
  });

  it('does nothing while disabled', () => {
    renderHook(() => useTable('ABCDEF', false));
    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it("puts the turn deadline on this browser's clock, whatever its skew", () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.open());
    const clientNow = Date.now();
    // The server's clock is an hour ahead of this browser's, and the turn ends 30s after the message.
    const serverNow = clientNow + 3_600_000;
    act(() =>
      FakeWebSocket.last.receive({ t: 'state', view: makeView({ deadline: serverNow + 30_000 }), now: serverNow }),
    );
    const left = result.current.view!.deadline! - Date.now();
    expect(left).toBeGreaterThan(29_000);
    expect(left).toBeLessThanOrEqual(30_000);
  });

  it('shows an emote over its seat for a few seconds, then removes it', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.open());
    act(() => FakeWebSocket.last.receive({ t: 'emote', seat: 2, id: 'clap' }));
    expect(result.current.emotes[2]?.id).toBe('clap');
    act(() => void vi.advanceTimersByTime(EMOTE_SHOW_MS - 1));
    expect(result.current.emotes[2]?.id).toBe('clap');
    act(() => void vi.advanceTimersByTime(2));
    expect(result.current.emotes).toEqual({});
  });

  it('replaces an emote with the next one from the same seat, which then lasts its full time', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.open());
    act(() => FakeWebSocket.last.receive({ t: 'emote', seat: 1, id: 'laugh' }));
    const first = result.current.emotes[1]!.key;
    act(() => void vi.advanceTimersByTime(EMOTE_SHOW_MS - 500));
    act(() => FakeWebSocket.last.receive({ t: 'emote', seat: 1, id: 'freeze' }));
    expect(result.current.emotes[1]).toMatchObject({ id: 'freeze' });
    expect(result.current.emotes[1]!.key).not.toBe(first);
    // The first one's timer must not remove the second early.
    act(() => void vi.advanceTimersByTime(600));
    expect(result.current.emotes[1]?.id).toBe('freeze');
    act(() => void vi.advanceTimersByTime(EMOTE_SHOW_MS));
    expect(result.current.emotes).toEqual({});
  });

  it('keeps the latest view, history and review from the server', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.open());
    expect(result.current.view).toBeNull();

    const view = makeView({ handNumber: 7 });
    act(() => FakeWebSocket.last.receive({ t: 'state', view }));
    expect(result.current.view?.handNumber).toBe(7);

    act(() => FakeWebSocket.last.receive({ t: 'history', hands: [] }));
    expect(result.current.history).toEqual([]);
    const data = { number: 3, heroSeat: 0, names: ['A', 'B'], events: [] };
    act(() => FakeWebSocket.last.receive({ t: 'review', data }));
    expect(result.current.review).toEqual(data);
  });

  it('sends messages only while the socket is open', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => result.current.send({ t: 'start' }));
    expect(FakeWebSocket.last.sent).toEqual([]);
    act(() => FakeWebSocket.last.open());
    act(() => result.current.send({ t: 'start' }));
    expect(FakeWebSocket.last.messages).toEqual([{ t: 'start' }]);
  });

  it('shows a server error for four seconds', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.receive({ t: 'error', message: 'not your turn' }));
    expect(result.current.error).toBe('not your turn');
    act(() => vi.advanceTimersByTime(3900));
    expect(result.current.error).toBe('not your turn');
    act(() => vi.advanceTimersByTime(200));
    expect(result.current.error).toBeNull();
  });

  it('reconnects with a growing delay after the connection drops', () => {
    const { result } = renderHook(() => useTable('ABCDEF', true));
    act(() => FakeWebSocket.last.open());
    act(() => FakeWebSocket.last.drop());
    expect(result.current.connected).toBe(false);
    expect(FakeWebSocket.instances).toHaveLength(1);

    act(() => vi.advanceTimersByTime(1000)); // 500 * 2^1
    expect(FakeWebSocket.instances).toHaveLength(2);
    act(() => FakeWebSocket.last.drop()); // never opened: the delay keeps growing
    act(() => vi.advanceTimersByTime(1000));
    expect(FakeWebSocket.instances).toHaveLength(2);
    act(() => vi.advanceTimersByTime(1000)); // 500 * 2^2
    expect(FakeWebSocket.instances).toHaveLength(3);
  });

  it('closes on unmount and does not reconnect', () => {
    const { unmount } = renderHook(() => useTable('ABCDEF', true));
    const ws = FakeWebSocket.last;
    unmount();
    expect(ws.readyState).toBe(FakeWebSocket.CLOSED);
    act(() => vi.advanceTimersByTime(20_000));
    expect(FakeWebSocket.instances).toHaveLength(1);
  });
});

describe('useNow', () => {
  it('ticks while active and stands still otherwise', () => {
    vi.setSystemTime(1_000_000);
    const { result, rerender } = renderHook(({ on }) => useNow(on), { initialProps: { on: false } });
    const first = result.current;
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current).toBe(first);

    rerender({ on: true });
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current).toBeGreaterThan(first);
  });
});
