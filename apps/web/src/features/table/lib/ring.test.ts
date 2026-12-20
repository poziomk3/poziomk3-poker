import { describe, expect, it } from 'vitest';
import { RING_CENTER, RING_RADIUS, hiddenHalfAngle, ringArc, ringOffset } from './ring';

describe('ringArc', () => {
  const { start, end } = ringArc();

  it('starts and ends where the name plate cuts the avatar, on both sides of the bottom', () => {
    expect(start.y).toBeCloseTo(end.y);
    expect(start.y).toBeGreaterThan(RING_CENTER); // below the middle
    expect(start.x).toBeLessThan(RING_CENTER); // lower left
    expect(end.x).toBeGreaterThan(RING_CENTER); // lower right
    expect(RING_CENTER - start.x).toBeCloseTo(end.x - RING_CENTER);
  });

  it('lies on the circle', () => {
    for (const p of [start, end]) expect(Math.hypot(p.x - RING_CENTER, p.y - RING_CENTER)).toBeCloseTo(RING_RADIUS);
  });

  it('hides only the part under the plate: the bit below the plate edge', () => {
    // The plate's top edge is 1.45em below the middle of a 2.29em ring.
    const half = hiddenHalfAngle();
    expect(half).toBeGreaterThan(40);
    expect(half).toBeLessThan(60);
    expect(Math.cos((half * Math.PI) / 180)).toBeCloseTo(1.45 / 2.294, 2);
  });

  it('draws clockwise over the top: a path that takes the long way round', () => {
    // M start, A r r 0 large=1 sweep=1 end
    expect(ringArc().d).toMatch(/^M[\d.]+ [\d.]+ A18 18 0 1 1 [\d.]+ [\d.]+$/);
  });
});

describe('ringOffset', () => {
  it('shows the whole arc at the start and none at the end, shrinking from the start clockwise', () => {
    expect(ringOffset(30_000, 30_000)).toBe(0);
    expect(ringOffset(15_000, 30_000)).toBe(-50);
    expect(ringOffset(0, 30_000)).toBe(-100);
  });

  it('never leaves the range', () => {
    expect(ringOffset(40_000, 30_000)).toBe(0);
    expect(ringOffset(-5, 30_000)).toBe(-100);
  });
});
