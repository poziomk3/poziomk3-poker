/**
 * The basic bet-sizing maths, for a pot of P (before the bet) and a bet of B.
 * A caller pays B to win P + B, so they need B / (P + 2B) of the pot. Every number here is a share of 0 to 1
 * except `odds`, which reads as "odds to 1".
 */
export interface BetMath {
  /** The bet as a share of the pot. */
  betPct: number;
  /** The equity a call needs to break even: B / (P + 2B). */
  requiredEquity: number;
  /** Pot odds as "x to 1": (P + B) / B. */
  odds: number;
  /** Minimum defence frequency: the share of hands that must continue so bluffs cannot profit: P / (P + B). */
  mdf: number;
  /** How often a pure bluff must work to break even: B / (P + B). */
  alpha: number;
  /** The share of a balanced betting range that can be bluffs: B / (P + 2B). */
  bluffShare: number;
}

const positive = (n: number) => Number.isFinite(n) && n > 0;

export function betMath(pot: number, bet: number): BetMath | null {
  if (!positive(pot) || !positive(bet)) return null;
  const share = bet / (pot + 2 * bet);
  return {
    betPct: bet / pot,
    requiredEquity: share,
    odds: (pot + bet) / bet,
    mdf: pot / (pot + bet),
    alpha: bet / (pot + bet),
    bluffShare: share,
  };
}

/** Stack-to-pot ratio: how many pots are left to play with. */
export function spr(stack: number, pot: number): number | null {
  if (!Number.isFinite(stack) || stack < 0 || !positive(pot)) return null;
  return stack / pot;
}

/** Reads a number typed into a box ("12,5" works too); anything else is null. */
export function parseAmount(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** The bet sizes people use most, as shares of the pot. */
export const SIZES = [0.25, 1 / 3, 0.5, 2 / 3, 0.75, 1, 1.5, 2] as const;

export interface SizeRow {
  size: number;
  bet: number;
  math: BetMath;
}

/** The maths for each common bet size into this pot. */
export function sizeTable(pot: number): SizeRow[] {
  if (!positive(pot)) return [];
  return SIZES.map((size) => ({ size, bet: pot * size, math: betMath(pot, pot * size)! }));
}
