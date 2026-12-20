import type { Card } from '@poker/engine';
import { type Combo, classesToCombos } from '@poker/review';
import { ids } from './cards';

export type Mode = 'hand' | 'range';

/** The concrete two-card hands a player can have: the one hand they picked, or every hand of the range. */
export function playerCombos(mode: Mode, cards: readonly Card[], classes: ReadonlySet<string>): Combo[] {
  if (mode === 'hand') {
    if (cards.length !== 2) return [];
    const [a, b] = ids(cards);
    return [[a!, b!]];
  }
  return classesToCombos(classes);
}

/** The share of all 1,326 two-card hands that `count` combos make up, from 0 to 1. */
export const shareOfHands = (count: number): number => count / 1326;
