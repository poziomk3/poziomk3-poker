import type { HandState, Card } from '@poker/engine';
import type { HistoryAction, TableSettings } from './types';

/** Display names of the hand categories, indexed by the evaluator's category number. */
export const HAND_NAMES = [
  'High card',
  'Pair',
  'Two pair',
  'Three of a kind',
  'Straight',
  'Flush',
  'Full house',
  'Four of a kind',
  'Straight flush',
];

export class TableError extends Error {}

export interface TableSeat {
  playerId: string;
  name: string;
  stack: number;
  connected: boolean;
  rebuysUsed: number;
  leaving: boolean;
}

export interface HandSeatInfo {
  seat: number;
  playerId: string;
  name: string;
}

/** Plain JSON-serializable state; safe to persist as-is. */
export interface TableState {
  id: string;
  hostId: string;
  settings: TableSettings;
  seats: (TableSeat | null)[];
  started: boolean;
  /** Table seat index of the dealer button, null before the first hand. */
  button: number | null;
  hand: HandState | null;
  /** hand seat index -> table seat info, for the current/last hand. */
  handSeats: HandSeatInfo[];
  /** When the current actor times out (epoch ms). */
  deadline: number | null;
  /** When the next hand starts (epoch ms), after a hand ends. */
  nextHandAt: number | null;
  handNumber: number;
  /**
   * Set while an all-in runout is being revealed street by street: how many board cards
   * are visible so far and when the next reveal happens. The hand is already decided
   * server-side; the result and payouts stay hidden until the runout finishes.
   */
  runout?: { shown: number; nextAt: number } | null;
  /** Finished hands, oldest first. Server-side: contains hole cards, never sent as-is. */
  history?: HandRecord[];
  /** Players the host removed; they cannot sit down again. Optional for older saved state. */
  banned?: string[];
}

export interface HandRecord {
  number: number;
  blinds: { small: number; big: number };
  players: { id: string; name: string; stack: number; hole: [Card, Card]; folded: boolean }[];
  blindsPosted: { player: string; kind: 'small' | 'big'; amount: number }[];
  actions: HistoryAction[];
  board: Card[];
  showdown: boolean;
  results: { id: string; name: string; amount: number; handName: string | null }[];
  /** Cards players chose to show after the hand: playerId -> card indexes. */
  shown: Record<string, number[]>;
}

export const NEXT_HAND_DELAY_MS = 5000;
export const HISTORY_LIMIT = 20;
/** Pause before the first runout card, and between later reveals. */
export const RUNOUT_FIRST_DELAY_MS = 1800;
export const RUNOUT_STEP_DELAY_MS = 2200;

/** Board cards that were already visible when the last betting action happened. */
export function boardAtLastAction(hand: HandState): number {
  let shown = 0;
  let atLast = 0;
  for (const e of hand.events) {
    if (e.type === 'board') shown += e.cards.length;
    else if (e.type === 'action') atLast = shown;
  }
  return atLast;
}

export function validateSettings(s: TableSettings): void {
  const int = Number.isInteger;
  if (!int(s.maxSeats) || s.maxSeats < 2 || s.maxSeats > 9) throw new TableError('maxSeats must be 2-9');
  if (!int(s.blinds.small) || !int(s.blinds.big) || s.blinds.small <= 0 || s.blinds.big < s.blinds.small)
    throw new TableError('invalid blinds');
  if (!int(s.startingStack) || s.startingStack < s.blinds.big * 2)
    throw new TableError('starting stack must be at least 2 big blinds');
  if (!int(s.turnSeconds) || s.turnSeconds < 5 || s.turnSeconds > 600)
    throw new TableError('turnSeconds must be 5-600');
  if (s.rebuys.mode === 'limited' && (!int(s.rebuys.max) || s.rebuys.max < 1))
    throw new TableError('invalid rebuy limit');
}
