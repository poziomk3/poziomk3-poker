import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMOTES } from '@poker/table';
import { EMOTE_SOUNDS, playEmoteSound } from './emoteSounds';

const synth = vi.hoisted(() => ({ tone: vi.fn(), noise: vi.fn() }));
vi.mock('@/shared/audio', () => ({ synth }));

beforeEach(() => vi.clearAllMocks());

describe('emote sounds', () => {
  it('has a sound for every emote, and each one makes some noise', () => {
    expect(Object.keys(EMOTE_SOUNDS).sort()).toEqual(EMOTES.map((e) => e.id).sort());
    for (const e of EMOTES) {
      synth.tone.mockClear();
      synth.noise.mockClear();
      playEmoteSound(e.id);
      expect(synth.tone.mock.calls.length + synth.noise.mock.calls.length).toBeGreaterThan(0);
    }
  });

  it('keeps every note quiet and short enough not to startle', () => {
    for (const e of EMOTES) {
      synth.tone.mockClear();
      playEmoteSound(e.id);
      for (const [, at, dur, opts] of synth.tone.mock.calls) {
        expect(at + dur).toBeLessThan(3);
        expect(opts?.vol ?? 0.15).toBeLessThanOrEqual(0.16);
      }
    }
  });
});
