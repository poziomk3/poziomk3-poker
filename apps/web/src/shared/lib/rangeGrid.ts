import { PREFLOP_ORDER } from '@poker/review';

const RANKS = 'AKQJT98765432';

export interface GridCell {
  /** `AKs`, `QJo`, `77`... */
  hand: string;
  /** 0 for the strongest starting hand, 1 for the weakest. */
  weakness: number;
}

/** The 13 x 13 chart of starting hands: pairs on the diagonal, suited above it, offsuit below it. */
export function rangeGrid(): GridCell[][] {
  const rank = new Map(PREFLOP_ORDER.map((hand, i) => [hand, i]));
  return Array.from({ length: 13 }, (_, row) =>
    Array.from({ length: 13 }, (_, col) => {
      const hi = RANKS[Math.min(row, col)]!;
      const lo = RANKS[Math.max(row, col)]!;
      const hand = row === col ? hi + lo : hi + lo + (col > row ? 's' : 'o');
      return { hand, weakness: (rank.get(hand) ?? PREFLOP_ORDER.length - 1) / (PREFLOP_ORDER.length - 1) };
    }),
  );
}
