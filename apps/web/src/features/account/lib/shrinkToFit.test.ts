import { describe, expect, it, vi } from 'vitest';
import { ATTEMPTS, shrinkToFit } from './shrinkToFit';

const blob = (size: number) => ({ size });

describe('shrinkToFit', () => {
  it('keeps the first result that fits and stops there', async () => {
    const render = vi.fn().mockResolvedValue(blob(5_000));
    expect(await shrinkToFit(render, 60_000)).toEqual(blob(5_000));
    expect(render).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenCalledWith(ATTEMPTS[0]);
  });

  it('goes smaller until it fits', async () => {
    const sizes = [90_000, 70_000, 50_000, 20_000];
    const render = vi.fn(async () => blob(sizes.shift()!));
    expect(await shrinkToFit(render, 60_000)).toEqual(blob(50_000));
    expect(render).toHaveBeenCalledTimes(3);
  });

  it('gives up with null when even the smallest is too big', async () => {
    const render = vi.fn().mockResolvedValue(blob(900_000));
    expect(await shrinkToFit(render, 60_000)).toBeNull();
    expect(render).toHaveBeenCalledTimes(ATTEMPTS.length);
  });

  it('skips attempts the browser could not produce, and empty ones', async () => {
    const results = [null, blob(0), blob(1_000)];
    expect(await shrinkToFit(async () => results.shift() ?? null, 60_000)).toEqual(blob(1_000));
  });

  it('tries sizes in falling order', () => {
    const sides = ATTEMPTS.map((a) => a.side);
    expect(sides).toEqual([...sides].sort((a, b) => b - a));
    expect(ATTEMPTS.map((a) => a.quality)).toEqual([...ATTEMPTS.map((a) => a.quality)].sort((a, b) => b - a));
  });
});
