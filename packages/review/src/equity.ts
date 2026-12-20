import { scoreIds } from '@poker/engine';
import type { Combo } from './ranges';

export const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The running sums of a Monte Carlo equity run, so runs can be added together and the error margin worked out. */
export interface EquityTally {
  /** Sum of the hero's share of the pot (0-1 per sample) over all valid samples. */
  sum: number;
  /** Sum of the squares of those shares. */
  sumSq: number;
  valid: number;
}

/**
 * Monte Carlo equity of `hero` against opponents whose hands are drawn from the given ranges
 * (`null` = any hand). Remaining board cards are dealt at random. Ties share the pot.
 * Samples where the opponents' ranges cannot be dealt (every hand clashes with a dead card) are skipped.
 */
export function equityTally(
  hero: Combo,
  board: readonly number[],
  opponents: (readonly Combo[] | null)[],
  samples: number,
  rng: () => number,
): EquityTally {
  const used = new Uint8Array(52);
  const pool = new Int8Array(52);
  const hbuf = new Int8Array(7);
  const obuf = new Int8Array(7);
  let total = 0;
  let sumSq = 0;
  let valid = 0;
  const need = 5 - board.length;
  const picks: Combo[] = [];

  for (let s = 0; s < samples; s++) {
    used.fill(0);
    used[hero[0]] = used[hero[1]] = 1;
    for (const c of board) used[c] = 1;
    picks.length = 0;
    let ok = true;
    for (const range of opponents) {
      let pick: Combo | null = null;
      for (let tries = 0; tries < 40 && !pick; tries++) {
        const cand: Combo = range
          ? range[Math.floor(rng() * range.length)]!
          : [Math.floor(rng() * 52), Math.floor(rng() * 52)];
        if (cand[0] !== cand[1] && !used[cand[0]] && !used[cand[1]]) pick = cand;
      }
      if (!pick) {
        ok = false;
        break;
      }
      used[pick[0]] = used[pick[1]] = 1;
      picks.push(pick);
    }
    if (!ok) continue;

    let n = 0;
    for (let id = 0; id < 52; id++) if (!used[id]) pool[n++] = id;
    for (let k = 0; k < need; k++) {
      const j = k + Math.floor(rng() * (n - k));
      const t = pool[k]!;
      pool[k] = pool[j]!;
      pool[j] = t;
    }
    hbuf[0] = hero[0];
    hbuf[1] = hero[1];
    board.forEach((c, i) => (hbuf[2 + i] = c));
    for (let k = 0; k < need; k++) hbuf[2 + board.length + k] = pool[k]!;
    const hs = scoreIds(hbuf, 7);

    let best = true;
    let ties = 0;
    for (const p of picks) {
      obuf[0] = p[0];
      obuf[1] = p[1];
      for (let k = 2; k < 7; k++) obuf[k] = hbuf[k]!;
      const os = scoreIds(obuf, 7);
      if (os > hs) {
        best = false;
        break;
      }
      if (os === hs) ties++;
    }
    const share = best ? 1 / (1 + ties) : 0;
    total += share;
    sumSq += share * share;
    valid++;
  }
  return { sum: total, sumSq, valid };
}

/** The hero's expected share of the pot, 0-1 (0 if no sample could be dealt). */
export function equity(
  hero: Combo,
  board: readonly number[],
  opponents: (readonly Combo[] | null)[],
  samples: number,
  rng: () => number,
): number {
  const t = equityTally(hero, board, opponents, samples, rng);
  return t.valid ? t.sum / t.valid : 0;
}
