export interface Preset {
  label: string;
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
    list = [2, 2.5, 3, 4].map((m) => ({ label: `${m}x`, to: clamp(m * i.bigBlind) }));
    list.push({ label: 'Pot', to: pot(1) });
  } else if (i.maxBet === 0) {
    const fractions: [string, number][] = [
      ['⅓ Pot', 1 / 3],
      ['½ Pot', 0.5],
      ['⅔ Pot', 2 / 3],
      ['¾ Pot', 0.75],
      ['Pot', 1],
    ];
    list = fractions.map(([label, f]) => ({ label, to: pot(f) }));
  } else {
    list = [
      { label: '2.5x', to: clamp(2.5 * i.maxBet) },
      { label: '3x', to: clamp(3 * i.maxBet) },
      { label: '4x', to: clamp(4 * i.maxBet) },
      { label: '½ Pot', to: pot(0.5) },
      { label: 'Pot', to: pot(1) },
    ];
  }
  list = [{ label: 'Min', to: i.minRaiseTo }, ...list, { label: 'All-in', to: i.maxRaiseTo }];
  // One button per amount. When sizes collapse the most informative label wins: All-in, then a specific size
  // (3x, ½ Pot), then the generic Pot, then Min. Between equals the later one stays.
  const rank = (label: string) => (label === 'All-in' ? 3 : label === 'Pot' ? 1 : label === 'Min' ? 0 : 2);
  const best = new Map<number, number>();
  list.forEach((x, idx) => {
    const cur = best.get(x.to);
    if (cur === undefined || rank(x.label) >= rank(list[cur]!.label)) best.set(x.to, idx);
  });
  return list.filter((x, idx) => best.get(x.to) === idx);
}
