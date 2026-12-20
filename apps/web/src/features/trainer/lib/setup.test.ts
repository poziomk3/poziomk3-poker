import { describe, expect, it } from 'vitest';
import { DECK_ROWS, boardIsComplete, ids } from './cards';
import { playerCombos, shareOfHands } from './setup';

describe('playerCombos', () => {
  it('is the one hand when two cards are picked', () => {
    expect(playerCombos('hand', ['As', 'Kh'], new Set(['QQ']))).toHaveLength(1);
  });
  it('is nothing until the second card is picked', () => {
    expect(playerCombos('hand', ['As'], new Set())).toEqual([]);
    expect(playerCombos('hand', [], new Set())).toEqual([]);
  });
  it('is every hand of the range, and ignores picked cards, in range mode', () => {
    expect(playerCombos('range', ['As', 'Kh'], new Set(['AA', 'AKs']))).toHaveLength(10);
    expect(playerCombos('range', [], new Set())).toEqual([]);
  });
});

describe('shareOfHands', () => {
  it('is out of all 1,326 hands', () => {
    expect(shareOfHands(6)).toBeCloseTo(6 / 1326);
    expect(shareOfHands(1326)).toBe(1);
    expect(shareOfHands(0)).toBe(0);
  });
});

describe('cards', () => {
  it('lays the deck out as four suits of thirteen, aces first', () => {
    expect(DECK_ROWS).toHaveLength(4);
    for (const row of DECK_ROWS) expect(row).toHaveLength(13);
    expect(DECK_ROWS[0]![0]).toBe('As');
    expect(DECK_ROWS[3]![12]).toBe('2c');
    expect(new Set(DECK_ROWS.flat()).size).toBe(52);
  });
  it('turns cards into distinct numbers', () => {
    expect(new Set(ids(DECK_ROWS.flat())).size).toBe(52);
  });
  it('only accepts an empty board, a flop, a turn or a river', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => boardIsComplete(DECK_ROWS[0]!.slice(0, n)))).toEqual([
      true,
      false,
      false,
      true,
      true,
      true,
    ]);
  });
});
