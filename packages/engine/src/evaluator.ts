import { type Card, rankValue } from './cards';

export const HandCategory = {
  HighCard: 0,
  Pair: 1,
  TwoPair: 2,
  ThreeOfAKind: 3,
  Straight: 4,
  Flush: 5,
  FullHouse: 6,
  FourOfAKind: 7,
  StraightFlush: 8,
} as const;

/**
 * Score of exactly five cards. Higher is better; equal scores tie.
 * Layout: category in bits 20+, then five 4-bit tiebreak ranks.
 */
export function evaluate5(cards: readonly Card[]): number {
  if (cards.length !== 5) throw new Error('evaluate5 needs exactly 5 cards');
  const counts = new Map<number, number>();
  const suits = new Set<string>();
  for (const c of cards) {
    const v = rankValue(c);
    counts.set(v, (counts.get(v) ?? 0) + 1);
    suits.add(c[1]!);
  }
  const flush = suits.size === 1;
  // Ranks ordered by (count desc, rank desc): this is the tiebreak order.
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let ordered = groups.map(([v]) => v);
  const shape = groups.map(([, n]) => n).join('');

  let straightHigh = 0;
  if (groups.length === 5) {
    const hi = ordered[0]!;
    if (hi - ordered[4]! === 4) straightHigh = hi;
    else if (ordered.join() === '14,5,4,3,2') straightHigh = 5; // wheel
  }

  let category: number;
  if (straightHigh && flush) category = HandCategory.StraightFlush;
  else if (shape === '41') category = HandCategory.FourOfAKind;
  else if (shape === '32') category = HandCategory.FullHouse;
  else if (flush) category = HandCategory.Flush;
  else if (straightHigh) category = HandCategory.Straight;
  else if (shape === '311') category = HandCategory.ThreeOfAKind;
  else if (shape === '221') category = HandCategory.TwoPair;
  else if (shape === '2111') category = HandCategory.Pair;
  else category = HandCategory.HighCard;

  if (straightHigh) ordered = [straightHigh];
  let score = category;
  for (let i = 0; i < 5; i++) score = (score << 4) | (ordered[i] ?? 0);
  return score;
}

/** Best five-card score from 5-7 cards. */
export function evaluateBest(cards: readonly Card[]): number {
  const n = cards.length;
  if (n < 5 || n > 7) throw new Error('evaluateBest needs 5-7 cards');
  let best = -1;
  for (let a = 0; a < n - 4; a++)
    for (let b = a + 1; b < n - 3; b++)
      for (let c = b + 1; c < n - 2; c++)
        for (let d = c + 1; d < n - 1; d++)
          for (let e = d + 1; e < n; e++) {
            const s = evaluate5([cards[a]!, cards[b]!, cards[c]!, cards[d]!, cards[e]!]);
            if (s > best) best = s;
          }
  return best;
}

export function categoryOf(score: number): number {
  return score >> 20;
}
