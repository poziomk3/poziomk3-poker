import { describe, expect, it } from 'vitest';
import { EMOTES } from '@poker/table';
import { GROUPS } from './lib/emotes';
import { type PresetId, presetLabel } from './lib/betPresets';
import { translator } from './messages';

const t = translator();
const has = (key: string) => (t as (k: string) => string)(key) !== key;

describe('table messages', () => {
  it('has a name for every emote and every emote group', () => {
    for (const e of EMOTES) expect(has(`emote.${e.id}`), e.id).toBe(true);
    for (const g of GROUPS) expect(has(`emote.group.${g.id}`), g.id).toBe(true);
  });

  it('has a name for every hand a player can be told they have', () => {
    for (const id of [
      'pair',
      'twoPair',
      'trips',
      'straight',
      'flush',
      'fullHouse',
      'quads',
      'straightFlush',
      'boardPlays',
    ])
      expect(has(`hand.${id}`), id).toBe(true);
  });

  it('words every bet size', () => {
    const ids: PresetId[] = ['min', 'allin', 'pot', 'third', 'half', 'twoThirds', 'threeQuarters', 'x2', 'x2.5', 'x3'];
    expect(ids.map((id) => presetLabel(id, t))).toEqual([
      'Min',
      'All-in',
      'Pot',
      '⅓ Pot',
      '½ Pot',
      '⅔ Pot',
      '¾ Pot',
      '2x',
      '2.5x',
      '3x',
    ]);
  });
});
