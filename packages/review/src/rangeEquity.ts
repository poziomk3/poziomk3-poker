import { type EquityTally, equityTally } from './equity';
import type { Combo } from './ranges';

/** Hands drawn from a range against hands drawn from another, run in pieces and added up as they finish. */
export interface RangeEquityRun {
  sum: number;
  sumSq: number;
  samples: number;
}

export const emptyRun = (): RangeEquityRun => ({ sum: 0, sumSq: 0, samples: 0 });

const clear = (combo: Combo, board: readonly number[]) => !board.includes(combo[0]) && !board.includes(combo[1]);

/**
 * Adds `samples` more deals to `run`: each picks a hand from the hero's range, a hand from the opponent's
 * (`null` = any hand) and the rest of the board at random. Hands that clash with the board are left out.
 * Returns false when nothing can be dealt, for example when every hero hand is on the board.
 */
export function addRangeEquity(
  run: RangeEquityRun,
  hero: readonly Combo[],
  villain: readonly Combo[] | null,
  board: readonly number[],
  samples: number,
  rng: () => number,
): boolean {
  const heroLive = hero.filter((c) => clear(c, board));
  const villainLive = villain ? villain.filter((c) => clear(c, board)) : null;
  if (heroLive.length === 0 || (villainLive && villainLive.length === 0)) return false;
  for (let i = 0; i < samples; i++) {
    const h = heroLive[Math.floor(rng() * heroLive.length)]!;
    const t: EquityTally = equityTally(h, board, [villainLive], 1, rng);
    run.sum += t.sum;
    run.sumSq += t.sumSq;
    run.samples += t.valid;
  }
  return run.samples > 0;
}

export interface RangeEquityResult {
  /** The hero's share of the pot, 0-1. */
  equity: number;
  samples: number;
  /** About 95% of the time the true value is within this much of `equity`. */
  margin: number;
}

/** The result so far, or null before any deal has worked. */
export function summarize(run: RangeEquityRun): RangeEquityResult | null {
  if (run.samples === 0) return null;
  const mean = run.sum / run.samples;
  const variance = Math.max(0, run.sumSq / run.samples - mean * mean);
  return { equity: mean, samples: run.samples, margin: 1.96 * Math.sqrt(variance / run.samples) };
}
