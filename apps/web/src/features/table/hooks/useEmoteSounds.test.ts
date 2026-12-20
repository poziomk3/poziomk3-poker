import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEmoteSounds } from './useEmoteSounds';

const sounds = vi.hoisted(() => ({ emote: vi.fn(), freeze: vi.fn() }));
vi.mock('@/shared/audio', () => ({ sounds }));

beforeEach(() => vi.clearAllMocks());

describe('useEmoteSounds', () => {
  it('pops for an ordinary emote and chimes for a freezing one, once each', () => {
    const { rerender } = renderHook(({ e }) => useEmoteSounds(e), {
      initialProps: { e: {} as Parameters<typeof useEmoteSounds>[0] },
    });
    rerender({ e: { 1: { id: 'clap', key: 1 } } });
    expect(sounds.emote).toHaveBeenCalledTimes(1);
    rerender({ e: { 1: { id: 'clap', key: 1 }, 2: { id: 'freeze', key: 2 } } });
    expect(sounds.emote).toHaveBeenCalledTimes(1);
    expect(sounds.freeze).toHaveBeenCalledTimes(1);
  });

  it('plays again for a new emote from the same seat', () => {
    const { rerender } = renderHook(({ e }) => useEmoteSounds(e), {
      initialProps: { e: { 1: { id: 'clap', key: 1 } } as Parameters<typeof useEmoteSounds>[0] },
    });
    rerender({ e: { 1: { id: 'laugh', key: 2 } } });
    expect(sounds.emote).toHaveBeenCalledTimes(2);
  });
});
