import { type Card, RANKS, SUITS, cardId } from '@poker/engine';

/** The deck laid out for picking: one row per suit, aces first. */
export const DECK_ROWS: Card[][] = ['s', 'h', 'd', 'c'].map((suit) =>
  [...RANKS].reverse().map((rank) => `${rank}${suit}` as Card),
);

export const ids = (cards: readonly Card[]): number[] => cards.map(cardId);

/** A board is empty, a flop, a turn or a river; one or two cards is a flop that is not finished. */
export const boardIsComplete = (cards: readonly Card[]): boolean => [0, 3, 4, 5].includes(cards.length);

export { SUITS };
