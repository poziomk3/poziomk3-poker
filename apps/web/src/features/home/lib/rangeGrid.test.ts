import { describe, expect, it } from 'vitest';
import { rangeGrid } from './rangeGrid';

describe('rangeGrid', () => {
  const grid = rangeGrid();
  const cells = grid.flat();

  it('is 13 by 13 with every starting hand exactly once', () => {
    expect(grid).toHaveLength(13);
    for (const row of grid) expect(row).toHaveLength(13);
    expect(new Set(cells.map((c) => c.hand)).size).toBe(169);
  });

  it('puts pairs on the diagonal, suited hands above it and offsuit hands below it', () => {
    expect(grid[0]![0]!.hand).toBe('AA');
    expect(grid[12]![12]!.hand).toBe('22');
    expect(grid[0]![1]!.hand).toBe('AKs');
    expect(grid[1]![0]!.hand).toBe('AKo');
    expect(grid[12]![0]!.hand).toBe('A2o');
  });

  it('shades by strength: aces strongest, seven-deuce offsuit near the bottom', () => {
    const by = new Map(cells.map((c) => [c.hand, c.weakness]));
    expect(by.get('AA')).toBe(0);
    expect(by.get('72o')!).toBeGreaterThan(0.9);
    expect(by.get('AKs')!).toBeLessThan(by.get('A2s')!);
    for (const c of cells) {
      expect(c.weakness).toBeGreaterThanOrEqual(0);
      expect(c.weakness).toBeLessThanOrEqual(1);
    }
  });
});
