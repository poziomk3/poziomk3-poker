import { type Card, categoryOf, evaluateBest } from '@poker/engine';

export type HandId =
  'pair' | 'twoPair' | 'trips' | 'straight' | 'flush' | 'fullHouse' | 'quads' | 'straightFlush' | 'boardPlays';

export interface HandInfo {
  /** A short category only (pair, flush), so its name always fits under the player's name. */
  id: HandId;
  /** 1 pair, 2 two pair / trips, 3 straight / flush, 4 full house or better. */
  tier: 1 | 2 | 3 | 4;
}

const BY_CATEGORY: Record<number, HandInfo> = {
  1: { id: 'pair', tier: 1 },
  2: { id: 'twoPair', tier: 2 },
  3: { id: 'trips', tier: 2 },
  4: { id: 'straight', tier: 3 },
  5: { id: 'flush', tier: 3 },
  6: { id: 'fullHouse', tier: 4 },
  7: { id: 'quads', tier: 4 },
  8: { id: 'straightFlush', tier: 4 },
};

/** What the player currently holds, or null when it is no better than high card. */
export function handInfo(hole: readonly Card[], board: readonly Card[]): HandInfo | null {
  if (hole.length < 2) return null;
  if (board.length === 0) return hole[0]![0] === hole[1]![0] ? BY_CATEGORY[1]! : null;
  const all = [...hole, ...board];
  if (all.length < 5) return null;
  const score = evaluateBest(all);
  const info = BY_CATEGORY[categoryOf(score)];
  if (!info) return null;
  // On the river, a hand made only of board cards is shared by everyone still in.
  if (board.length === 5 && evaluateBest(board) === score) return { ...info, id: 'boardPlays' };
  return info;
}
