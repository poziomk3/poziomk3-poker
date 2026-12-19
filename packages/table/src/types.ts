import type { Action, Card, LegalActions } from '@poker/engine';

export type RebuyRule = { mode: 'off' } | { mode: 'limited'; max: number } | { mode: 'unlimited' };

export interface TableSettings {
  maxSeats: number;
  /** Chips every player starts with (and refills up to). No currency exists outside a table. */
  startingStack: number;
  blinds: { small: number; big: number };
  turnSeconds: number;
  rebuys: RebuyRule;
}

/** What a client sends over the WebSocket. */
export type ClientMessage =
  | { t: 'join'; name: string; seat?: number }
  | { t: 'start' }
  | { t: 'action'; action: Action }
  | { t: 'rebuy' }
  | { t: 'leave' };

export type ServerMessage = { t: 'state'; view: TableView } | { t: 'error'; message: string };

export interface LastAction {
  action: 'fold' | 'check' | 'call' | 'raise';
  /** Chips added by this action. */
  amount: number;
  /** Street total after the action. */
  to: number;
  allIn: boolean;
}

export interface SeatView {
  index: number;
  playerId: string;
  name: string;
  stack: number;
  bet: number;
  folded: boolean;
  allIn: boolean;
  inHand: boolean;
  isButton: boolean;
  connected: boolean;
  leaving: boolean;
  /** Own cards, or revealed cards at showdown. Null when hidden or not dealt. */
  cards: [Card, Card] | null;
  /** Latest action this street (a fold stays for the rest of the hand). */
  lastAction: LastAction | null;
  /** Name of the made hand, shown only for showdown hands, e.g. "Flush". */
  handName: string | null;
  /** True when the seat holds live cards (shown face-down to others). */
  hasCards: boolean;
}

export interface TableView {
  tableId: string;
  hostId: string;
  settings: TableSettings;
  phase: 'lobby' | 'hand' | 'between-hands';
  handNumber: number;
  seats: (SeatView | null)[];
  board: Card[];
  pot: number;
  street: string | null;
  toAct: number | null;
  /** Epoch ms when the current actor times out. */
  deadline: number | null;
  /** The viewer's seat index, or null for spectators. */
  you: number | null;
  /** Present only when it is the viewer's turn. */
  legal: Omit<LegalActions, 'seat'> | null;
  result: { showdown: boolean; payouts: { seat: number; amount: number }[] } | null;
}
