import { scoreIds } from '@poker/engine';
import { PREFLOP_ORDER } from './preflopRank';
import { classOfIds, combosOfClass, comboCount } from './hands';

export type Combo = [number, number];
export const TOTAL_COMBOS = 1326;

const CLASS_INDEX = new Map(PREFLOP_ORDER.map((c, i) => [c, i]));
const CUMULATIVE: number[] = [];
{
  let sum = 0;
  for (const c of PREFLOP_ORDER) CUMULATIVE.push((sum += comboCount(c)));
}

/** "Top X%" position of a hand: share of all combos that rank at or above it (1-100). */
export function handPercentile(a: number, b: number): number {
  const i = CLASS_INDEX.get(classOfIds(a, b))!;
  return (CUMULATIVE[i]! / TOTAL_COMBOS) * 100;
}

const preflopCache = new Map<number, Combo[]>();

/** Concrete combos of the strongest `percent`% of starting hands, minus dead cards. */
export function preflopRange(percent: number, dead: ReadonlySet<number>): Combo[] {
  const key = Math.max(1, Math.min(100, Math.round(percent)));
  let all = preflopCache.get(key);
  if (!all) {
    all = [];
    const limit = (key / 100) * TOTAL_COMBOS;
    for (let i = 0; i < PREFLOP_ORDER.length && (i === 0 || CUMULATIVE[i - 1]! < limit); i++)
      all.push(...combosOfClass(PREFLOP_ORDER[i]!));
    preflopCache.set(key, all);
  }
  return all.filter(([a, b]) => !dead.has(a) && !dead.has(b));
}

/**
 * Strongest `percent`% of hands on this board, ranked by made hand on the river and by
 * simulated equity against a random hand earlier (so draws count). Dead cards excluded.
 */
export function boardRange(board: number[], dead: ReadonlySet<number>, percent: number, rng: () => number): Combo[] {
  const combos: Combo[] = [];
  for (let a = 0; a < 52; a++) {
    if (dead.has(a)) continue;
    for (let b = a + 1; b < 52; b++) if (!dead.has(b)) combos.push([a, b]);
  }
  const strength = new Map<Combo, number>();
  const buf = new Int8Array(9);
  const opp = new Int8Array(9);
  const pool = new Int8Array(52);
  for (const c of combos) {
    if (board.length === 5) {
      buf[0] = c[0];
      buf[1] = c[1];
      board.forEach((x, i) => (buf[2 + i] = x));
      strength.set(c, scoreIds(buf, 7));
      continue;
    }
    // Equity vs a random hand over a few random run-outs; the board's own cards and ours are dead.
    let n = 0;
    for (let id = 0; id < 52; id++) if (id !== c[0] && id !== c[1] && !board.includes(id)) pool[n++] = id;
    const need = 5 - board.length;
    let won = 0;
    const SAMPLES = 36;
    for (let s = 0; s < SAMPLES; s++) {
      for (let k = 0; k < need + 2; k++) {
        const j = k + Math.floor(rng() * (n - k));
        const t = pool[k]!;
        pool[k] = pool[j]!;
        pool[j] = t;
      }
      buf[0] = c[0];
      buf[1] = c[1];
      opp[0] = pool[0]!;
      opp[1] = pool[1]!;
      board.forEach((x, i) => (buf[2 + i] = opp[2 + i] = x));
      for (let k = 0; k < need; k++) buf[2 + board.length + k] = opp[2 + board.length + k] = pool[2 + k]!;
      const h = scoreIds(buf, 7);
      const o = scoreIds(opp, 7);
      won += h > o ? 1 : h === o ? 0.5 : 0;
    }
    strength.set(c, won / SAMPLES);
  }
  combos.sort((x, y) => strength.get(y)! - strength.get(x)!);
  return combos.slice(0, Math.max(1, Math.ceil((percent / 100) * combos.length)));
}
