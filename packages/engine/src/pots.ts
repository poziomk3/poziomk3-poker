export interface Pot {
  amount: number;
  /** Seat indices that can win this pot (not folded, contributed at least up to this layer). */
  eligible: number[];
}

/**
 * Builds main + side pots from each seat's total contribution to the hand.
 * Call after uncalled bets have been returned. Adjacent layers with the same
 * eligible set are merged.
 */
export function computePots(seats: readonly { totalBet: number; folded: boolean }[]): Pot[] {
  const levels = [...new Set(seats.map((s) => s.totalBet).filter((t) => t > 0))].sort((a, b) => a - b);
  const pots: Pot[] = [];
  let prev = 0;
  let carry = 0;
  for (const level of levels) {
    let amount = 0;
    for (const s of seats) amount += Math.min(s.totalBet, level) - Math.min(s.totalBet, prev);
    prev = level;
    carry += amount;
    const eligible: number[] = [];
    seats.forEach((s, i) => {
      if (!s.folded && s.totalBet >= level) eligible.push(i);
    });
    if (eligible.length === 0) continue; // dead money; carried into the next layer
    const last = pots[pots.length - 1];
    if (last && last.eligible.join() === eligible.join()) last.amount += carry;
    else pots.push({ amount: carry, eligible });
    carry = 0;
  }
  if (carry > 0 && pots.length > 0) pots[pots.length - 1]!.amount += carry;
  return pots;
}
