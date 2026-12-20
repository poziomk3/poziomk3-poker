export interface Pos {
  x: number;
  y: number;
}

/** Radii of the ellipse that runs along the middle of the rail, in % of the table. */
const SEAT_RX = 48.6;
const SEAT_RY = 48;

const angle = (i: number, anchor: number, n: number) => Math.PI / 2 + (2 * Math.PI * ((i - anchor + n) % n)) / n;

/** Seat positions in % of the table, on the rail, rotated so `anchor` (your seat) is at the bottom. */
export function seatPos(i: number, anchor: number, n: number): Pos {
  const a = angle(i, anchor, n);
  return { x: 50 + SEAT_RX * Math.cos(a), y: 50 + SEAT_RY * Math.sin(a) };
}

/** Where a seat's bet chips sit: between the seat and the middle of the table. */
export function betPos(i: number, anchor: number, n: number): Pos {
  const a = angle(i, anchor, n);
  return { x: 50 + 28 * Math.cos(a), y: 50 + 19 * Math.sin(a) };
}

/** Where the dealer button rests: beside the seat's bets, a little round the table. */
export function dealerPos(i: number, anchor: number, n: number): Pos {
  const a = angle(i, anchor, n) + 0.4;
  return { x: 50 + 36 * Math.cos(a), y: 50 + 29 * Math.sin(a) };
}

/** Seats in the top half hold their cards below the name, toward the middle, so nothing leaves the table. */
export const cardsBelow = (pos: Pos): boolean => pos.y < 42;

export const POT_POS: Pos = { x: 50, y: 42 };
