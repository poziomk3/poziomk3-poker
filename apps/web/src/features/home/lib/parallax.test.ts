import { describe, expect, it } from 'vitest';
import { centreOffset, clampShift } from './parallax';

describe('centreOffset', () => {
  const view = { top: 100, height: 800 }; // its middle is at 500

  it('is zero when the section is centred in the view', () => {
    expect(centreOffset({ top: 400, height: 200 }, view)).toBe(0);
  });

  it('is positive while the section is still below the middle, and negative once it has passed', () => {
    expect(centreOffset({ top: 700, height: 200 }, view)).toBe(300);
    expect(centreOffset({ top: 0, height: 200 }, view)).toBe(-400);
  });

  it('grows by exactly the scrolled distance', () => {
    const before = centreOffset({ top: 600, height: 300 }, view);
    const after = centreOffset({ top: 540, height: 300 }, view);
    expect(before - after).toBe(60);
  });
});

describe('clampShift', () => {
  it('rounds to whole pixels and keeps ordinary values', () => {
    expect(clampShift(12.6)).toBe(13);
    expect(clampShift(-250)).toBe(-250);
  });

  it('stops at the limit in both directions', () => {
    expect(clampShift(99999)).toBe(1200);
    expect(clampShift(-99999)).toBe(-1200);
    expect(clampShift(500, 100)).toBe(100);
  });
});
