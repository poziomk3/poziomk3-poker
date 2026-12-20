import { type Card, categoryOf, evaluateBest } from '@poker/engine';

export interface HandInfo {
  text: string;
  /** 1 pair, 2 two pair / trips, 3 straight / flush, 4 full house or better. */
  tier: 1 | 2 | 3 | 4;
}

const NAME: Record<number, string> = { 14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack', 10: 'Ten' };
const many = (r: number) => (NAME[r] ? (r === 12 ? 'Queens' : `${NAME[r]}s`) : `${r}s`);
const high = (r: number) => (NAME[r] ? `${NAME[r]} high` : `${r} high`);
const rankOf = (c: Card) => '23456789TJQKA'.indexOf(c[0]!) + 2;

/** What the player currently holds, or null when it is no better than high card. */
export function handInfo(hole: readonly Card[], board: readonly Card[]): HandInfo | null {
  if (hole.length < 2) return null;
  if (board.length === 0) {
    return hole[0]![0] === hole[1]![0] ? { text: `Pocket ${many(rankOf(hole[0]!))}`, tier: 1 } : null;
  }
  const all = [...hole, ...board];
  if (all.length < 5) return null;
  const score = evaluateBest(all);
  const cat = categoryOf(score);
  if (cat === 0) return null;
  const r = [(score >> 16) & 15, (score >> 12) & 15, (score >> 8) & 15, (score >> 4) & 15, score & 15] as [
    number,
    number,
    number,
    number,
    number,
  ];

  let info: HandInfo;
  switch (cat) {
    case 1:
      info = { text: `Pair of ${many(r[0])}`, tier: 1 };
      break;
    case 2:
      info = { text: `Two pair, ${many(r[0])} and ${many(r[1])}`, tier: 2 };
      break;
    case 3:
      info = { text: `Three ${many(r[0])}`, tier: 2 };
      break;
    case 4:
      info = { text: `Straight, ${high(r[0])}`, tier: 3 };
      break;
    case 5:
      info = { text: `Flush, ${high(r[0])}`, tier: 3 };
      break;
    case 6:
      info = { text: `Full house, ${many(r[0])} over ${many(r[1])}`, tier: 4 };
      break;
    case 7:
      info = { text: `Four ${many(r[0])}`, tier: 4 };
      break;
    default:
      info = { text: r[0] === 14 ? 'Royal flush' : `Straight flush, ${high(r[0])}`, tier: 4 };
  }
  // On the river, a hand made only of board cards is shared by everyone still in.
  if (board.length === 5 && evaluateBest(board) === score) info = { ...info, text: `Board plays: ${info.text}` };
  return info;
}
