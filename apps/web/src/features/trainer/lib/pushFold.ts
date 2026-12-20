/** How many two-card hands a starting-hand class stands for: 6 pairs, 4 suited, 12 offsuit. */
export const comboCount = (hand: string): number => (hand.length === 2 ? 6 : hand[2] === 's' ? 4 : 12);

/** The share of all 1,326 two-card hands that a strategy plays, given how often it plays each class (0-1). */
export function shareOfAllHands(classes: readonly string[], frequency: readonly number[]): number {
  let played = 0;
  classes.forEach((hand, i) => (played += comboCount(hand) * (frequency[i] ?? 0)));
  return played / 1326;
}

/** A result in big blinds with its sign, to two decimals: "+0.52", "-0.33", "0". */
export function signed(blinds: number): string {
  const rounded = Math.round(blinds * 100) / 100;
  return rounded > 0 ? `+${rounded}` : String(rounded);
}

export type Verdict = 'always' | 'never' | 'mixed';

/** Whether a hand is always, never or sometimes played. A hair either side of 0 and 1 counts as the extreme. */
export function verdict(frequency: number): Verdict {
  if (frequency >= 0.99) return 'always';
  if (frequency <= 0.01) return 'never';
  return 'mixed';
}
