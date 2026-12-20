/** How much of the turn timer bar is left, from 1 (full) to 0 (empty), for `remainingMs` of `totalMs`. */
export function barScale(remainingMs: number, totalMs: number): number {
  if (totalMs <= 0) return 0;
  return Math.min(1, Math.max(0, remainingMs / totalMs));
}
