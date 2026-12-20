import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEmoteSounds } from './useEmoteSounds';

const play = vi.hoisted(() => vi.fn());
vi.mock('../lib/emoteSounds', () => ({ playEmoteSound: play }));

beforeEach(() => vi.clearAllMocks());

describe('useEmoteSounds', () => {
  it("plays each emote's own sound once, when it appears", () => {
    const { rerender } = renderHook(({ e }) => useEmoteSounds(e), {
      initialProps: { e: {} as Parameters<typeof useEmoteSounds>[0] },
    });
    rerender({ e: { 1: { id: 'clap', key: 1 } } });
    expect(play).toHaveBeenCalledExactlyOnceWith('clap');
    rerender({ e: { 1: { id: 'clap', key: 1 }, 2: { id: 'dead', key: 2 } } });
    expect(play).toHaveBeenCalledTimes(2);
    expect(play).toHaveBeenLastCalledWith('dead');
  });

  it('plays again for a new emote from the same seat', () => {
    const { rerender } = renderHook(({ e }) => useEmoteSounds(e), {
      initialProps: { e: { 1: { id: 'clap', key: 1 } } as Parameters<typeof useEmoteSounds>[0] },
    });
    rerender({ e: { 1: { id: 'laugh', key: 2 } } });
    expect(play).toHaveBeenCalledTimes(2);
  });
});
