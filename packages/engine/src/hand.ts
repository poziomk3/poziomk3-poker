import { type Card, type RandomInt, newDeck, secureRandomInt, shuffle } from './cards';
import { evaluateBest } from './evaluator';
import { type Pot, computePots } from './pots';

/**
 * No-Limit Texas Hold'em single-hand state machine.
 *
 * Pure and immutable from the caller's view: `applyAction` returns a new state.
 * The state contains hidden information (deck, hole cards) and must stay on the
 * server; use `visibleEvents` to build what a given player may see.
 *
 * Known simplifications (v1): no antes, no burn cards, no straddles, no run-it-twice,
 * all showdown hands are shown (no mucking), and several short all-ins that together
 * add up to a full raise do not reopen betting.
 */

export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'complete';

export interface Blinds {
  small: number;
  big: number;
}

export interface Seat {
  id: string;
  stack: number;
  /** Chips put in on the current street. */
  bet: number;
  /** Chips put in over the whole hand. */
  totalBet: number;
  folded: boolean;
  allIn: boolean;
  hasActed: boolean;
  canRaise: boolean;
  hole: [Card, Card];
}

export type Action =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  /** `to` is the total bet for this street after raising (a bet when nobody has bet yet). */
  | { type: 'raise'; to: number };

export type HandEvent =
  | {
      type: 'hand-start';
      button: number;
      smallBlindSeat: number;
      bigBlindSeat: number;
      seats: { id: string; stack: number }[];
      blinds: Blinds;
    }
  /** Private: only visible to `seat`. */
  | { type: 'deal-hole'; seat: number; cards: [Card, Card] }
  | { type: 'post-blind'; seat: number; blind: 'small' | 'big'; amount: number }
  | { type: 'action'; seat: number; action: Action['type']; amount: number; to: number; allIn: boolean }
  | { type: 'board'; street: 'flop' | 'turn' | 'river'; cards: Card[] }
  | { type: 'uncalled-return'; seat: number; amount: number }
  | { type: 'showdown'; seat: number; cards: [Card, Card]; score: number }
  | { type: 'award'; seat: number; amount: number; pot: number };

export interface HandResult {
  showdown: boolean;
  pots: Pot[];
  /** Chips won per seat (includes returned uncalled bets only via stacks, not here). */
  payouts: number[];
}

export interface HandState {
  seats: Seat[];
  button: number;
  blinds: Blinds;
  street: Street;
  board: Card[];
  /** Remaining undealt cards. Server-only. */
  deck: Card[];
  toAct: number | null;
  currentBet: number;
  /** Size of the last full raise on this street (minimum raise increment). */
  minRaise: number;
  events: HandEvent[];
  result: HandResult | null;
}

export interface LegalActions {
  seat: number;
  canFold: true;
  canCheck: boolean;
  /** Chips needed to call (capped by stack); 0 when checking is possible. */
  callAmount: number;
  canRaise: boolean;
  minRaiseTo: number;
  maxRaiseTo: number;
}

export class IllegalActionError extends Error {}

export interface CreateHandOptions {
  /** Players dealt in, in seat order. Stacks must be positive integers. */
  players: { id: string; stack: number }[];
  /** Index into `players` of the dealer button. */
  button: number;
  blinds: Blinds;
  /** Pre-ordered deck (index 0 is dealt first) for tests/replays. Default: secure shuffle. */
  deck?: Card[];
  randomInt?: RandomInt;
}

export function createHand(opts: CreateHandOptions): HandState {
  const { players, button, blinds } = opts;
  const n = players.length;
  if (n < 2 || n > 10) throw new RangeError('2-10 players required');
  if (!Number.isInteger(button) || button < 0 || button >= n) throw new RangeError('bad button');
  if (
    !Number.isInteger(blinds.small) ||
    !Number.isInteger(blinds.big) ||
    blinds.small <= 0 ||
    blinds.big < blinds.small
  )
    throw new RangeError('bad blinds');
  if (new Set(players.map((p) => p.id)).size !== n) throw new Error('duplicate player ids');
  for (const p of players)
    if (!Number.isInteger(p.stack) || p.stack <= 0) throw new RangeError(`bad stack for ${p.id}`);

  const deck = (opts.deck ?? shuffle(newDeck(), opts.randomInt ?? secureRandomInt)).slice();
  if (deck.length < n * 2 + 5) throw new Error('deck too small');

  const sb = n === 2 ? button : (button + 1) % n;
  const bb = n === 2 ? (button + 1) % n : (button + 2) % n;

  const holes: Card[][] = players.map(() => []);
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) holes[(sb + k) % n]!.push(deck.shift()!);

  const seats: Seat[] = players.map((p, i) => ({
    id: p.id,
    stack: p.stack,
    bet: 0,
    totalBet: 0,
    folded: false,
    allIn: false,
    hasActed: false,
    canRaise: true,
    hole: [holes[i]![0]!, holes[i]![1]!],
  }));

  const s: HandState = {
    seats,
    button,
    blinds,
    street: 'preflop',
    board: [],
    deck,
    toAct: null,
    currentBet: 0,
    minRaise: blinds.big,
    events: [],
    result: null,
  };
  s.events.push({
    type: 'hand-start',
    button,
    smallBlindSeat: sb,
    bigBlindSeat: bb,
    seats: players.map((p) => ({ id: p.id, stack: p.stack })),
    blinds,
  });
  seats.forEach((seat, i) => s.events.push({ type: 'deal-hole', seat: i, cards: seat.hole }));

  postBlind(s, sb, 'small', blinds.small);
  postBlind(s, bb, 'big', blinds.big);
  s.currentBet = Math.max(...seats.map((x) => x.bet));

  advance(s, n === 2 ? button : (bb + 1) % n);
  return s;
}

function pay(seat: Seat, amount: number): void {
  seat.stack -= amount;
  seat.bet += amount;
  seat.totalBet += amount;
  if (seat.stack === 0) seat.allIn = true;
}

function postBlind(s: HandState, i: number, blind: 'small' | 'big', amount: number): void {
  const seat = s.seats[i]!;
  const paid = Math.min(amount, seat.stack);
  pay(seat, paid);
  s.events.push({ type: 'post-blind', seat: i, blind, amount: paid });
}

export function getLegalActions(s: HandState): LegalActions | null {
  if (s.toAct === null) return null;
  const seat = s.seats[s.toAct]!;
  const callAmount = Math.min(s.currentBet - seat.bet, seat.stack);
  const maxRaiseTo = seat.bet + seat.stack;
  const canRaise = seat.canRaise && maxRaiseTo > s.currentBet;
  return {
    seat: s.toAct,
    canFold: true,
    canCheck: callAmount === 0,
    callAmount,
    canRaise,
    minRaiseTo: canRaise ? Math.min(s.currentBet + s.minRaise, maxRaiseTo) : 0,
    maxRaiseTo: canRaise ? maxRaiseTo : 0,
  };
}

export function applyAction(state: HandState, action: Action): HandState {
  const legal = getLegalActions(state);
  if (!legal) throw new IllegalActionError('hand is over');
  const s = structuredClone(state);
  const i = legal.seat;
  const seat = s.seats[i]!;
  const n = s.seats.length;

  switch (action.type) {
    case 'fold':
      seat.folded = true;
      s.events.push({ type: 'action', seat: i, action: 'fold', amount: 0, to: seat.bet, allIn: false });
      break;
    case 'check':
      if (!legal.canCheck) throw new IllegalActionError('cannot check facing a bet');
      seat.hasActed = true;
      s.events.push({ type: 'action', seat: i, action: 'check', amount: 0, to: seat.bet, allIn: false });
      break;
    case 'call': {
      if (legal.callAmount === 0) throw new IllegalActionError('nothing to call');
      pay(seat, legal.callAmount);
      seat.hasActed = true;
      s.events.push({
        type: 'action',
        seat: i,
        action: 'call',
        amount: legal.callAmount,
        to: seat.bet,
        allIn: seat.allIn,
      });
      break;
    }
    case 'raise': {
      const to = action.to;
      if (!legal.canRaise) throw new IllegalActionError('raise not allowed');
      if (!Number.isInteger(to) || to < legal.minRaiseTo || to > legal.maxRaiseTo)
        throw new IllegalActionError(`raise must be between ${legal.minRaiseTo} and ${legal.maxRaiseTo}`);
      const size = to - s.currentBet;
      const full = size >= s.minRaise;
      const amount = to - seat.bet;
      pay(seat, amount);
      seat.hasActed = true;
      for (const [j, o] of s.seats.entries()) {
        if (j === i || o.folded || o.allIn) continue;
        if (!full && o.hasActed) o.canRaise = false; // incomplete raise does not reopen betting
        if (full) o.canRaise = true;
        o.hasActed = false;
      }
      if (full) s.minRaise = size;
      s.currentBet = to;
      s.events.push({ type: 'action', seat: i, action: 'raise', amount, to, allIn: seat.allIn });
      break;
    }
  }
  advance(s, (i + 1) % n);
  return s;
}

function liveCount(s: HandState): number {
  return s.seats.filter((x) => !x.folded).length;
}

function findNext(s: HandState, from: number): number {
  const n = s.seats.length;
  const canAct = s.seats.filter((x) => !x.folded && !x.allIn).length;
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n;
    const x = s.seats[i]!;
    if (x.folded || x.allIn) continue;
    if (x.bet < s.currentBet || (!x.hasActed && canAct >= 2)) return i;
  }
  return -1;
}

function advance(s: HandState, from: number): void {
  for (;;) {
    if (liveCount(s) === 1) return finish(s, false);
    const next = findNext(s, from);
    if (next !== -1) {
      s.toAct = next;
      return;
    }
    s.toAct = null;
    if (s.street === 'river') return finish(s, true);
    dealNextStreet(s);
    from = (s.button + 1) % s.seats.length;
  }
}

function dealNextStreet(s: HandState): void {
  const take = (k: number) => s.deck.splice(0, k);
  if (s.street === 'preflop') {
    s.street = 'flop';
    s.board.push(...take(3));
  } else if (s.street === 'flop') {
    s.street = 'turn';
    s.board.push(...take(1));
  } else {
    s.street = 'river';
    s.board.push(...take(1));
  }
  s.events.push({
    type: 'board',
    street: s.street as 'flop' | 'turn' | 'river',
    cards: s.street === 'flop' ? s.board.slice(0, 3) : s.board.slice(-1),
  });
  for (const x of s.seats) {
    x.bet = 0;
    x.hasActed = false;
    x.canRaise = true;
  }
  s.currentBet = 0;
  s.minRaise = s.blinds.big;
}

function returnUncalled(s: HandState): void {
  const sorted = s.seats.map((x, i) => ({ i, t: x.totalBet })).sort((a, b) => b.t - a.t);
  const top = sorted[0]!;
  const second = sorted[1]!;
  if (top.t > second.t) {
    const diff = top.t - second.t;
    const seat = s.seats[top.i]!;
    seat.totalBet -= diff;
    seat.stack += diff;
    if (seat.stack > 0) seat.allIn = false;
    s.events.push({ type: 'uncalled-return', seat: top.i, amount: diff });
  }
}

function finish(s: HandState, showdown: boolean): void {
  s.toAct = null;
  returnUncalled(s);
  const n = s.seats.length;
  const scores = new Map<number, number>();
  if (showdown) {
    s.seats.forEach((x, i) => {
      if (x.folded) return;
      const score = evaluateBest([...x.hole, ...s.board]);
      scores.set(i, score);
      s.events.push({ type: 'showdown', seat: i, cards: x.hole, score });
    });
  }
  const pots = computePots(s.seats);
  const payouts = new Array<number>(n).fill(0);
  pots.forEach((pot, potIndex) => {
    let winners = pot.eligible;
    if (showdown) {
      const best = Math.max(...pot.eligible.map((i) => scores.get(i)!));
      winners = pot.eligible.filter((i) => scores.get(i) === best);
    }
    // Odd chips go to the winners closest to the left of the button.
    winners = [...winners].sort((a, b) => ((a - s.button - 1 + n) % n) - ((b - s.button - 1 + n) % n));
    const share = Math.floor(pot.amount / winners.length);
    const extra = pot.amount - share * winners.length;
    winners.forEach((w, k) => {
      const amount = share + (k < extra ? 1 : 0);
      payouts[w]! += amount;
      s.seats[w]!.stack += amount;
      s.events.push({ type: 'award', seat: w, amount, pot: potIndex });
    });
  });
  s.street = 'complete';
  s.result = { showdown, pots, payouts };
}

export function totalPot(s: HandState): number {
  return s.seats.reduce((sum, x) => sum + x.totalBet, 0);
}

/** Events a given seat is allowed to see: everything public plus their own hole cards. */
export function visibleEvents(s: HandState, seat: number): HandEvent[] {
  return s.events.filter((e) => e.type !== 'deal-hole' || e.seat === seat);
}
