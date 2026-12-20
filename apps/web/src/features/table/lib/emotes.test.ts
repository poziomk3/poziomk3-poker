import { describe, expect, it } from 'vitest';
import { EMOTES } from '@poker/table';
import { GROUPS, LOOKS, emoteInfo, emotesIn, isIce } from './emotes';

describe('emote looks', () => {
  it('gives every catalogue emote a glyph and a movement', () => {
    for (const e of EMOTES) {
      expect(LOOKS[e.id].glyph.length).toBeGreaterThan(0);
      expect(LOOKS[e.id].fx).toBeTruthy();
    }
    expect(Object.keys(LOOKS)).toHaveLength(EMOTES.length);
  });

  it('lists the groups in order, each with emotes', () => {
    expect(GROUPS.map((g) => g.id)).toEqual(['chat', 'poker', 'ice']);
    for (const g of GROUPS) expect(emotesIn(g.id).length).toBeGreaterThan(0);
  });

  it('knows which emotes freeze the seat', () => {
    expect(isIce('freeze')).toBe(true);
    expect(isIce('clap')).toBe(false);
    expect(emoteInfo('freeze').label).toBe('Freeze!');
  });
});
