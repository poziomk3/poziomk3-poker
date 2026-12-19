export interface Pos { x: number; y: number }

/** Seat positions in % of the felt, rotated so `anchor` (your seat) is at the bottom. */
export function seatPos(i: number, anchor: number, n: number): Pos {
  const a = Math.PI / 2 + (2 * Math.PI * ((i - anchor + n) % n)) / n;
  return { x: 50 + 41 * Math.cos(a), y: 50 + 41 * Math.sin(a) };
}

/** Where a seat's bet chips sit: between the seat and the middle of the table. */
export function betPos(i: number, anchor: number, n: number): Pos {
  const a = Math.PI / 2 + (2 * Math.PI * ((i - anchor + n) % n)) / n;
  return { x: 50 + 25 * Math.cos(a), y: 50 + 20.5 * Math.sin(a) };
}

/** Where the dealer button rests: beside the seat's bets, a little round the table. */
export function dealerPos(i: number, anchor: number, n: number): Pos {
  const a = Math.PI / 2 + (2 * Math.PI * ((i - anchor + n) % n)) / n + 0.34;
  return { x: 50 + 31 * Math.cos(a), y: 50 + 26 * Math.sin(a) };
}

export const POT_POS: Pos = { x: 50, y: 39 };

export function avatarColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 55% 42%)`;
}
