import { describe, expect, it } from 'vitest';
import { EMOTES } from '@poker/table';
import { GROUPS, LOOKS, emoteInfo, emotesIn, frostsSeat, variantOf } from './emotes';

describe('emote looks', () => {
  it('gives every catalogue emote an emoji and at least two ways to move', () => {
    for (const e of EMOTES) {
      const look = LOOKS[e.id];
      expect(look.glyph).toBeTruthy();
      expect(look.fx.length).toBeGreaterThanOrEqual(2);
      expect(new Set(look.fx).size).toBe(look.fx.length); // the variations differ
    }
    expect(Object.keys(LOOKS)).toHaveLength(EMOTES.length);
  });

  it('lists the groups in order, each with emotes', () => {
    expect(GROUPS.map((g) => g.id)).toEqual(['chat', 'poker']);
    for (const g of GROUPS) expect(emotesIn(g.id).length).toBeGreaterThan(0);
  });

  it('frosts the seat only for the freezing face', () => {
    expect(frostsSeat('cold')).toBe(true);
    for (const e of EMOTES) if (e.id !== 'cold') expect(frostsSeat(e.id)).toBe(false);
    expect(emoteInfo('cold').label).toBe('Ice cold');
  });

  it('gives the skull the slapstick ones', () => {
    expect(LOOKS.dead.fx).toEqual(['drop', 'chatter', 'ghost']);
  });
});

describe('variantOf', () => {
  it('steps through the variations as the key counts up, and starts over', () => {
    const fx = LOOKS.dead.fx;
    expect([0, 1, 2, 3, 4].map((k) => variantOf('dead', k))).toEqual([fx[0], fx[1], fx[2], fx[0], fx[1]]);
  });

  it('never fails on an odd key', () => {
    expect(LOOKS.clap.fx).toContain(variantOf('clap', -7));
  });
});
