import type { Action, Card, HandEvent, LegalActions } from '@poker/engine';
import type { EmoteId } from './emotes';

export type CardPair = [Card | null, Card | null];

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
  | { t: 'leave' }
  /** Host only. */
  | { t: 'settings'; settings: TableSettings }
  /** Host only: remove the player in this seat. */
  | { t: 'kick'; seat: number }
  /** Show cards after the hand: indexes 0 and/or 1 of your hole cards. */
  | { t: 'show'; cards: number[] }
  | { t: 'history' }
  | { t: 'review' }
  /** A reaction shown over your seat. Throttled by the server. */
  | { t: 'emote'; id: EmoteId };

export type ServerMessage =
  /** `now` is the server's clock when it sent this, so the client can correct its countdowns for clock skew. */
  | { t: 'state'; view: TableView; now?: number }
  | { t: 'history'; hands: HandRecordView[] }
  | { t: 'review'; data: ReviewData | null }
  /** Someone in `seat` sent an emote. Relayed to everyone; not part of the table state. */
  | { t: 'emote'; seat: number; id: EmoteId }
  | { t: 'error'; message: string };

/**
 * Everything a player may use to review their last hand: events they could see, cut off
 * where their involvement ended. The review itself is computed on the client.
 */
export interface ReviewData {
  number: number;
  heroSeat: number;
  names: string[];
  events: HandEvent[];
}

export interface HistoryAction {
  street: 'preflop' | 'flop' | 'turn' | 'river';
  player: string;
  action: 'fold' | 'check' | 'call' | 'raise';
  amount: number;
  to: number;
  allIn: boolean;
}

/** One finished hand as a given viewer may see it (other players' hole cards only if shown). */
export interface HandRecordView {
  number: number;
  blinds: { small: number; big: number };
  players: { name: string; stack: number; cards: CardPair | null; you: boolean }[];
  blindsPosted: { player: string; kind: 'small' | 'big'; amount: number }[];
  actions: HistoryAction[];
  board: Card[];
  showdown: boolean;
  results: { player: string; amount: number; handName: string | null }[];
}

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
  /** Cards this viewer can see: own cards, showdown cards, or cards the player chose to show. */
  cards: CardPair | null;
  /** Indexes (0/1) of this player's cards that everyone can see. */
  shown: number[];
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
  /** True when the viewer's hand is over (folded, or the hand ended) and a review can be requested. */
  reviewReady: boolean;
  /** Present only when it is the viewer's turn. */
  legal: Omit<LegalActions, 'seat'> | null;
  result: { showdown: boolean; payouts: { seat: number; amount: number }[] } | null;
}
