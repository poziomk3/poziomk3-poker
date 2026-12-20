import { describe, expect, it } from 'vitest';
import { cropSquare } from './cropSquare';

describe('cropSquare', () => {
  it('cuts the middle out of a wide picture', () => {
    expect(cropSquare(400, 200)).toEqual({ x: 100, y: 0, side: 200 });
  });

  it('cuts the middle out of a tall picture', () => {
    expect(cropSquare(200, 500)).toEqual({ x: 0, y: 150, side: 200 });
  });

  it('keeps a square picture whole', () => {
    expect(cropSquare(300, 300)).toEqual({ x: 0, y: 0, side: 300 });
  });

  it('stays inside the picture when the difference is odd', () => {
    const c = cropSquare(101, 50);
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.side).toBeLessThanOrEqual(101);
  });
});
