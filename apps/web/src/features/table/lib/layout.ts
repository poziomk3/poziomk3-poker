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

/**
 * Where the dealer button rests: on the rail right beside its player's avatar, on the side away from their cards
 * (toward the bottom of the table for seats in the lower half, toward the top for the upper half), so it is clear
 * whose button it is.
 */
export function dealerPos(i: number, anchor: number, n: number): Pos {
  const a = angle(i, anchor, n);
  const sin = Math.sin(a);
  // Step along the rail toward the nearer of the bottom (90°) and top (270°) of the table.
  const pole = sin > -0.2 ? Math.PI / 2 : (3 * Math.PI) / 2;
  const diff = Math.atan2(Math.sin(pole - a), Math.cos(pole - a));
  const dir = Math.abs(diff) < 1e-6 ? -1 : Math.sign(diff);
  const b = a + dir * 0.16;
  return { x: 50 + SEAT_RX * 0.95 * Math.cos(b), y: 50 + SEAT_RY * 0.95 * Math.sin(b) };
}

/** Seats in the top half hold their cards below the name, toward the middle, so nothing leaves the table. */
export const cardsBelow = (pos: Pos): boolean => pos.y < 42;

export const POT_POS: Pos = { x: 50, y: 38.5 };
