import { useMemo, useState } from 'react';
import type { Card } from '@poker/engine';
import type { Combo } from '@poker/review';
import { type Mode, playerCombos } from '../lib/setup';
import { type RangeInput, useRangeInput } from './useRangeInput';

export interface Player {
  mode: Mode;
  setMode: (mode: Mode) => void;
  /** The cards picked in hand mode. */
  cards: Card[];
  setCards: (cards: Card[]) => void;
  range: RangeInput;
  /** Every hand this player can have right now. */
  combos: Combo[];
}

/** One side of the matchup: an exact hand or a range, and what it comes to. */
export function usePlayer(initial: { mode: Mode; cards: Card[]; range: string }): Player {
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [cards, setCards] = useState<Card[]>(initial.cards);
  const range = useRangeInput(initial.range);
  const combos = useMemo(() => playerCombos(mode, cards, range.classes), [mode, cards, range.classes]);
  return { mode, setMode, cards, setCards, range, combos };
}
