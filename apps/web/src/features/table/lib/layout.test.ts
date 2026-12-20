import { describe, expect, it } from 'vitest';
import { POT_POS, betPos, cardsBelow, dealerPos, seatPos } from './layout';

describe('table layout', () => {
  it('puts the anchor seat at the bottom centre', () => {
    const p = seatPos(2, 2, 6);
    expect(p.x).toBeCloseTo(50);
    expect(p.y).toBeGreaterThan(90);
  });

  it('seats players on the rail, at the very edge of the table', () => {
    for (let i = 0; i < 6; i++) {
      const p = seatPos(i, 0, 6);
      // On the ellipse through the rail: further out than 90% of the way to the edge.
      const edge = Math.hypot((p.x - 50) / 50, (p.y - 50) / 50);
      expect(edge).toBeGreaterThan(0.9);
      expect(edge).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the cards of top-half seats below their name', () => {
    expect(cardsBelow(seatPos(3, 0, 6))).toBe(true); // straight across from you
    expect(cardsBelow(seatPos(0, 0, 6))).toBe(false); // you, at the bottom
    expect(cardsBelow(seatPos(1, 0, 6))).toBe(false); // lower left
    expect(cardsBelow(seatPos(2, 0, 6))).toBe(true); // upper left
  });

  it('spreads six seats to six distinct places', () => {
    const spots = new Set(
      Array.from({ length: 6 }, (_, i) => seatPos(i, 0, 6)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    );
    expect(spots.size).toBe(6);
  });

  it('rotates so everybody keeps their relative position', () => {
    const a = seatPos(3, 0, 6);
    const b = seatPos(4, 1, 6);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.y).toBeCloseTo(a.y);
  });

  it('keeps the dealer button right next to its own seat, and never on top of the avatar', () => {
    for (let n = 2; n <= 9; n++) {
      for (let i = 0; i < n; i++) {
        const seat = seatPos(i, 0, n);
        const d = dealerPos(i, 0, n);
        const gap = Math.hypot(d.x - seat.x, d.y - seat.y);
        expect(gap).toBeLessThan(11);
        expect(gap).toBeGreaterThan(4);
      }
    }
  });

  it('keeps bets between the seat and the middle', () => {
    for (let i = 0; i < 6; i++) {
      const seat = seatPos(i, 0, 6);
      const bet = betPos(i, 0, 6);
      const dist = (p: { x: number; y: number }) => Math.hypot(p.x - 50, p.y - 50);
      expect(dist(bet)).toBeLessThan(dist(seat));
    }
    expect(POT_POS.x).toBe(50);
  });
});
