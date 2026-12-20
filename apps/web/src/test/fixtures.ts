import type { LegalActions } from '@poker/engine';
import type { SeatView, TableSettings, TableView } from '@poker/table';

export const SETTINGS: TableSettings = {
  maxSeats: 6,
  startingStack: 1000,
  blinds: { small: 10, big: 20 },
  turnSeconds: 30,
  rebuys: { mode: 'limited', max: 2 },
};

export function makeSeat(index: number, over: Partial<SeatView> = {}): SeatView {
  return {
    index,
    playerId: `p${index}`,
    name: ['Alice', 'Bob', 'Carol', 'Dave', 'Erin', 'Frank'][index] ?? `P${index}`,
    stack: 1000,
    bet: 0,
    folded: false,
    allIn: false,
    inHand: true,
    isButton: false,
    connected: true,
    leaving: false,
    cards: null,
    shown: [],
    lastAction: null,
    handName: null,
    hasCards: true,
    ...over,
  };
}

/** Alice (seat 0, the viewer, host) vs Bob in a hand, nobody to act unless overridden. */
export function makeView(over: Partial<TableView> = {}): TableView {
  return {
    tableId: 'ABCDEF',
    hostId: 'p0',
    settings: SETTINGS,
    phase: 'hand',
    handNumber: 1,
    seats: [makeSeat(0, { cards: ['As', 'Kd'], isButton: true }), makeSeat(1), null, null, null, null],
    board: [],
    pot: 30,
    street: 'preflop',
    toAct: null,
    deadline: null,
    you: 0,
    reviewReady: false,
    legal: null,
    result: null,
    ...over,
  };
}

export function makeLegal(over: Partial<Omit<LegalActions, 'seat'>> = {}): NonNullable<TableView['legal']> {
  return { canFold: true, canCheck: false, callAmount: 20, canRaise: true, minRaiseTo: 40, maxRaiseTo: 1000, ...over };
}
