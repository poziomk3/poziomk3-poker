import type { Text } from '../messages';

/** Which size a preset is, independent of language: `x3` is three times, `third` a third of the pot. */
export type PresetId = 'min' | 'allin' | 'pot' | 'third' | 'half' | 'twoThirds' | 'threeQuarters' | `x${number}`;

export interface Preset {
  id: PresetId;
  /** The total the player would raise or bet to. */
  to: number;
}

export interface PresetInput {
  minRaiseTo: number;
  maxRaiseTo: number;
  /** Chips needed to call. */
  callAmount: number;
  /** Highest bet on the table this street. */
  maxBet: number;
  /** This player's own bet this street. */
  myBet: number;
  pot: number;
  street: string | null;
  bigBlind: number;
}

/**
 * One-click bet sizes for the current spot. Opening preflop is in big blinds, an unopened postflop pot is pot
 * fractions, and facing a bet is multiples of that bet. Sizes that collapse to the same amount appear once.
 */
export function betPresets(i: PresetInput): Preset[] {
  const clamp = (v: number) => Math.min(Math.max(Math.round(v), i.minRaiseTo), i.maxRaiseTo);
  const base = Math.max(i.maxBet, i.myBet);
  const pot = (f: number) => clamp(base + f * (i.pot + i.callAmount));
  let list: Preset[];
  if (i.street === 'preflop' && i.maxBet <= i.bigBlind) {
    list = [2, 2.5, 3, 4].map((m) => ({ id: `x${m}` as const, to: clamp(m * i.bigBlind) }));
    list.push({ id: 'pot', to: pot(1) });
  } else if (i.maxBet === 0) {
    const fractions: [PresetId, number][] = [
      ['third', 1 / 3],
      ['half', 0.5],
      ['twoThirds', 2 / 3],
      ['threeQuarters', 0.75],
      ['pot', 1],
    ];
    list = fractions.map(([id, f]) => ({ id, to: pot(f) }));
  } else {
    list = [
      { id: 'x2.5', to: clamp(2.5 * i.maxBet) },
      { id: 'x3', to: clamp(3 * i.maxBet) },
      { id: 'x4', to: clamp(4 * i.maxBet) },
      { id: 'half', to: pot(0.5) },
      { id: 'pot', to: pot(1) },
    ];
  }
  list = [{ id: 'min', to: i.minRaiseTo }, ...list, { id: 'allin', to: i.maxRaiseTo }];
  // One button per amount. When sizes collapse the most informative one wins: all-in, then a specific size
  // (3x, half pot), then the generic pot, then the minimum. Between equals the later one stays.
  const rank = (id: PresetId) => (id === 'allin' ? 3 : id === 'pot' ? 1 : id === 'min' ? 0 : 2);
  const best = new Map<number, number>();
  list.forEach((x, idx) => {
    const cur = best.get(x.to);
    if (cur === undefined || rank(x.id) >= rank(list[cur]!.id)) best.set(x.to, idx);
  });
  return list.filter((x, idx) => best.get(x.to) === idx);
}

/** The words on a preset's button. */
export function presetLabel(id: PresetId, t: Text): string {
  switch (id) {
    case 'min':
      return t('preset.min');
    case 'allin':
      return t('preset.allIn');
    case 'pot':
      return t('preset.pot');
    case 'third':
      return t('preset.third');
    case 'half':
      return t('preset.half');
    case 'twoThirds':
      return t('preset.twoThirds');
    case 'threeQuarters':
      return t('preset.threeQuarters');
    default:
      return t('preset.times', { n: Number(id.slice(1)) });
  }
}
