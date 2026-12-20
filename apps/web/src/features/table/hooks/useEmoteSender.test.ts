import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EMOTE_BURST, EMOTE_GAP_MS } from '@poker/table';
import { useEmoteSender } from './useEmoteSender';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});
afterEach(() => vi.useRealTimers());

describe('useEmoteSender', () => {
  it('sends an emote and then makes you wait', () => {
    const send = vi.fn();
    const { result } = renderHook(() => useEmoteSender(send));
    expect(result.current.cooling).toBe(false);
    act(() => result.current.sendEmote('clap'));
    expect(send).toHaveBeenCalledWith({ t: 'emote', id: 'clap' });
    expect(result.current.cooling).toBe(true);
    act(() => void vi.advanceTimersByTime(EMOTE_GAP_MS + 10));
    expect(result.current.cooling).toBe(false);
  });

  it('does not send an emote that came too soon', () => {
    const send = vi.fn();
    const { result } = renderHook(() => useEmoteSender(send));
    act(() => result.current.sendEmote('clap'));
    act(() => void vi.advanceTimersByTime(300));
    act(() => result.current.sendEmote('laugh'));
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('stops a long run of emotes even when each is spaced out, then allows them again', () => {
    const send = vi.fn();
    const { result } = renderHook(() => useEmoteSender(send));
    for (let i = 0; i < EMOTE_BURST.count + 2; i++) {
      act(() => result.current.sendEmote('wow'));
      act(() => void vi.advanceTimersByTime(EMOTE_GAP_MS));
    }
    expect(send).toHaveBeenCalledTimes(EMOTE_BURST.count);
    act(() => void vi.advanceTimersByTime(EMOTE_BURST.windowMs));
    act(() => result.current.sendEmote('wow'));
    expect(send).toHaveBeenCalledTimes(EMOTE_BURST.count + 1);
  });
});
