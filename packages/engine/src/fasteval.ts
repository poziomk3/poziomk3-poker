import type { Card } from './cards';
import { RANKS, SUITS } from './cards';

/**
 * Fast evaluation for Monte Carlo work. Cards are integers 0-51: id = (rank - 2) * 4 + suit,
 * suits indexed as in SUITS. Scores use the same layout as `evaluate5`/`evaluateBest`
 * (category in bits 20+, then five 4-bit tiebreak ranks), so results are comparable.
 */

export function cardId(card: Card): number {
  return RANKS.indexOf(card[0] as (typeof RANKS)[number]) * 4 + SUITS.indexOf(card[1] as (typeof SUITS)[number]);
}

export function idToCard(id: number): Card {
  return `${RANKS[id >> 2]}${SUITS[id & 3]}` as Card;
}

const rc = new Uint8Array(15);
const sm = new Int32Array(4);

/** Highest card of a straight in a rank bitmask (bit r = rank r, 2..14), or 0. Ace plays low too. */
function straightHigh(mask: number): number {
  const m = mask | ((mask >> 14) & 1 ? 2 : 0); // ace as rank 1 (bit 1)
  for (let hi = 14; hi >= 5; hi--) {
    const need = 0b11111 << (hi - 4);
    if ((m & need) === need) return hi;
  }
  return 0;
}

function pack(category: number, a = 0, b = 0, c = 0, d = 0, e = 0): number {
  return (((((((((category << 4) | a) << 4) | b) << 4) | c) << 4) | d) << 4) | e;
}

function popcount(x: number): number {
  let n = 0;
  while (x) {
    x &= x - 1;
    n++;
  }
  return n;
}

/** Score of the best five-card hand among the first `n` (5-7) card ids. */
export function scoreIds(ids: ArrayLike<number>, n: number): number {
  rc.fill(0);
  sm[0] = sm[1] = sm[2] = sm[3] = 0;
  let all = 0;
  for (let i = 0; i < n; i++) {
    const id = ids[i]!;
    const r = (id >> 2) + 2;
    rc[r]!++;
    sm[id & 3]! |= 1 << r;
    all |= 1 << r;
  }
  let flushMask = 0;
  for (let s = 0; s < 4; s++) if (popcount(sm[s]!) >= 5) flushMask = sm[s]!;
  if (flushMask) {
    const sf = straightHigh(flushMask);
    if (sf) return pack(8, sf);
  }

  let quad = 0,
    trip = 0,
    trip2 = 0,
    pair = 0,
    pair2 = 0;
  for (let r = 14; r >= 2; r--) {
    const c = rc[r]!;
    if (c === 4) quad = quad || r;
    else if (c === 3) {
      if (!trip) trip = r;
      else if (!trip2) trip2 = r;
    } else if (c === 2) {
      if (!pair) pair = r;
      else if (!pair2) pair2 = r;
    }
  }
  const kickers = (exclude: number[], count: number): number[] => {
    const out: number[] = [];
    for (let r = 14; r >= 2 && out.length < count; r--) if (rc[r]! > 0 && !exclude.includes(r)) out.push(r);
    return out;
  };
  if (quad) return pack(7, quad, kickers([quad], 1)[0]!);
  if (trip && (trip2 || pair)) return pack(6, trip, Math.max(trip2, pair));
  if (flushMask) {
    const top: number[] = [];
    for (let r = 14; r >= 2 && top.length < 5; r--) if (flushMask & (1 << r)) top.push(r);
    return pack(5, top[0], top[1], top[2], top[3], top[4]);
  }
  const st = straightHigh(all);
  if (st) return pack(4, st);
  if (trip) {
    const k = kickers([trip], 2);
    return pack(3, trip, k[0], k[1]);
  }
  if (pair && pair2) return pack(2, pair, pair2, kickers([pair, pair2], 1)[0]!);
  if (pair) {
    const k = kickers([pair], 3);
    return pack(1, pair, k[0], k[1], k[2]);
  }
  const k = kickers([], 5);
  return pack(0, k[0], k[1], k[2], k[3], k[4]);
}
