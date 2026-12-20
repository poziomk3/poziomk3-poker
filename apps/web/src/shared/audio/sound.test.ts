import { beforeEach, describe, expect, it, vi } from 'vitest';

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
