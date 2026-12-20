import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return import('./sound');
}

beforeEach(() => localStorage.clear());

describe('volume', () => {
  it('starts at full volume', async () => {
    expect((await load()).getVolume()).toBe(1);
  });

  it('is remembered between visits', async () => {
    const first = await load();
    first.setVolume(0.35);
    expect((await load()).getVolume()).toBe(0.35);
  });

  it('stays between 0 and 1', async () => {
    const sound = await load();
    sound.setVolume(7);
    expect(sound.getVolume()).toBe(1);
    sound.setVolume(-2);
    expect(sound.getVolume()).toBe(0);
    sound.setVolume(Number.NaN);
    expect(sound.getVolume()).toBe(1);
  });

  it('ignores a corrupt stored value', async () => {
    localStorage.setItem('poker.volume', 'loud');
    expect((await load()).getVolume()).toBe(1);
  });
});

describe('mute', () => {
  it('is remembered and independent of the volume', async () => {
    const sound = await load();
    sound.setVolume(0.5);
    sound.setMuted(true);
    const again = await load();
    expect(again.isMuted()).toBe(true);
    expect(again.getVolume()).toBe(0.5);
  });
});

describe('armAudioUnlock', () => {
  /** A stand-in for the browser's audio engine that stays suspended until `allow` is set. */
  function fakeAudio() {
    const state = { allow: false, resumes: 0 };
    class FakeContext {
      state: 'suspended' | 'running' = 'suspended';
      currentTime = 0;
      sampleRate = 8000;
      destination = {};
      resume() {
        state.resumes++;
        if (state.allow) this.state = 'running';
        return Promise.resolve();
      }
    }
    vi.stubGlobal('AudioContext', FakeContext);
    return state;
  }

  afterEach(() => vi.unstubAllGlobals());

  it('keeps trying on every gesture until the engine is running, then stops listening', async () => {
    const audio = fakeAudio();
    const sound = await load();
    const stop = sound.armAudioUnlock();

    window.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    audio.allow = false;
    window.dispatchEvent(new Event('keydown'));
    await Promise.resolve();
    const whileLocked = audio.resumes;
    expect(whileLocked).toBeGreaterThanOrEqual(2);

    audio.allow = true;
    window.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    await Promise.resolve();
    const afterUnlock = audio.resumes;
    window.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    expect(audio.resumes).toBe(afterUnlock); // no longer listening
    stop();
  });

  it('can be cancelled', async () => {
    const audio = fakeAudio();
    const sound = await load();
    sound.armAudioUnlock()();
    window.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    expect(audio.resumes).toBe(0);
  });
});

describe('synth', () => {
  it('plays nothing while muted', async () => {
    const created = vi.fn();
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          created();
        }
      },
    );
    const { synth, setMuted } = await load();
    setMuted(true);
    synth.tone(440, 0, 0.1);
    synth.noise(0, 0.1, 1000);
    expect(created).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
