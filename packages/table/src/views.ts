import { categoryOf, getLegalActions, totalPot, visibleEvents, type HandEvent } from '@poker/engine';
import { HAND_NAMES, type HandRecord, type TableState } from './state';
import type { CardPair, HandRecordView, LastAction, ReviewData, SeatView, TableView } from './types';

export const seatIndex = (state: TableState, playerId: string): number =>
  state.seats.findIndex((x) => x?.playerId === playerId);

/** True while a hand is being played (not yet complete). */
export const isHandActive = (state: TableState): boolean => state.hand !== null && state.hand.street !== 'complete';

/** Per-player view; `playerId` null for spectators. Never leaks others' hidden cards. */
export function buildView(state: TableState, playerId: string | null): TableView {
  const s = state;
  const hand = s.hand;
  const you = playerId ? seatIndex(state, playerId) : -1;
  const showdown = hand?.result?.showdown ?? false;
  const revealing = !!s.runout && !!hand;
  const last = s.history?.at(-1);
  const record = last && last.number === s.handNumber && !revealing ? last : null;

  // Latest action per hand seat; non-fold actions clear when a new street is dealt.
  const lastActions = new Map<number, LastAction>();
  const handScores = new Map<number, number>();
  for (const e of hand?.events ?? []) {
    if (e.type === 'board') {
      for (const [k, v] of lastActions) if (v.action !== 'fold') lastActions.delete(k);
    } else if (e.type === 'action') {
      lastActions.set(e.seat, { action: e.action, amount: e.amount, to: e.to, allIn: e.allIn });
    } else if (e.type === 'showdown') {
      handScores.set(e.seat, e.score);
    }
  }

  const seats: (SeatView | null)[] = s.seats.map((seat, t) => {
    if (!seat) return null;
    const h = s.handSeats.findIndex((x) => x.seat === t && x.playerId === seat.playerId);
    const hs = hand && h !== -1 ? hand.seats[h]! : null;
    const mine = playerId !== null && seat.playerId === playerId;
    const revealed = hs !== null && (mine || (showdown && !hs.folded));
    const publicIdx = hs === null ? [] : showdown && !hs.folded ? [0, 1] : (record?.shown[seat.playerId] ?? []);
    let cards: CardPair | null = null;
    if (hs) {
      if (mine) cards = [hs.hole[0], hs.hole[1]];
      else if (publicIdx.length)
        cards = [publicIdx.includes(0) ? hs.hole[0] : null, publicIdx.includes(1) ? hs.hole[1] : null];
    }
    return {
      index: t,
      playerId: seat.playerId,
      name: seat.name,
      stack: hs ? hs.stack - (revealing ? (hand!.result?.payouts[h] ?? 0) : 0) : seat.stack,
      bet: hs && hand!.street !== 'complete' ? hs.bet : 0,
      folded: hs?.folded ?? false,
      allIn: hs?.allIn ?? false,
      inHand: hs !== null,
      isButton: s.button === t,
      connected: seat.connected,
      leaving: seat.leaving,
      cards,
      shown: publicIdx,
      lastAction: hs && h !== -1 ? (lastActions.get(h) ?? null) : null,
      handName:
        !revealing && revealed && showdown && h !== -1 && handScores.has(h)
          ? HAND_NAMES[categoryOf(handScores.get(h)!)]!
          : null,
      hasCards: hs !== null && !hs.folded,
    };
  });

  let legal: TableView['legal'] = null;
  let toAct: number | null = null;
  if (hand && hand.toAct !== null) {
    toAct = s.handSeats[hand.toAct]!.seat;
    if (toAct === you) {
      const { seat: _seat, ...rest } = getLegalActions(hand)!;
      legal = rest;
    }
  }

  let result: TableView['result'] = null;
  if (hand?.result && !revealing) {
    result = {
      showdown: hand.result.showdown,
      payouts: hand.result.payouts
        .map((amount, h) => ({ seat: s.handSeats[h]!.seat, amount }))
        .filter((p) => p.amount > 0),
    };
  }

  return {
    tableId: s.id,
    hostId: s.hostId,
    settings: s.settings,
    phase: !s.started ? 'lobby' : isHandActive(state) || revealing ? 'hand' : 'between-hands',
    handNumber: s.handNumber,
    seats,
    board: hand ? (revealing ? hand.board.slice(0, s.runout!.shown) : [...hand.board]) : [],
    pot: hand && (hand.street !== 'complete' || revealing) ? totalPot(hand) : 0,
    street: hand ? hand.street : null,
    toAct,
    deadline: s.deadline,
    you: you === -1 ? null : you,
    reviewReady: playerId !== null && isReviewReady(state, playerId),
    legal,
    result,
  };
}

/** True when `playerId`'s part in the current/last hand is over, so a review may be shown. */
export function isReviewReady(state: TableState, playerId: string): boolean {
  const s = state;
  const hand = s.hand;
  const h = s.handSeats.findIndex((x) => x.playerId === playerId);
  if (!hand || h === -1) return false;
  return hand.seats[h]!.folded || (hand.street === 'complete' && !s.runout);
}

/**
 * Data for the post-hand review. Contains only what this player could see, and for a player
 * who folded it stops at their fold, so nothing that happens afterwards can influence it.
 */
export function buildReviewData(state: TableState, playerId: string): ReviewData | null {
  if (!isReviewReady(state, playerId)) return null;
  const s = state;
  const hand = s.hand!;
  const h = s.handSeats.findIndex((x) => x.playerId === playerId);
  let events = visibleEvents(hand, h);
  if (hand.seats[h]!.folded) {
    const i = events.findIndex((e) => e.type === 'action' && e.seat === h && e.action === 'fold');
    if (i !== -1) events = events.slice(0, i + 1);
  }
  return { number: s.handNumber, heroSeat: h, names: s.handSeats.map((x) => x.name), events };
}

/** Events of the current/last hand that `playerId` may see. */
export function visibleEventsFor(state: TableState, playerId: string): HandEvent[] {
  const h = state.handSeats.findIndex((x) => x.playerId === playerId);
  return state.hand && h !== -1 ? visibleEvents(state.hand, h) : [];
}

/** Finished hands as `playerId` may see them, newest first. */
export function buildHistory(state: TableState, playerId: string): HandRecordView[] {
  return [...(state.history ?? [])].reverse().map((r) => {
    const view = (p: HandRecord['players'][number]): CardPair | null => {
      if (p.id === playerId || (r.showdown && !p.folded)) return [p.hole[0], p.hole[1]];
      const shown = r.shown[p.id] ?? [];
      return shown.length ? [shown.includes(0) ? p.hole[0] : null, shown.includes(1) ? p.hole[1] : null] : null;
    };
    return {
      number: r.number,
      blinds: r.blinds,
      players: r.players.map((p) => ({ name: p.name, stack: p.stack, cards: view(p), you: p.id === playerId })),
      blindsPosted: r.blindsPosted,
      actions: r.actions,
      board: r.board,
      showdown: r.showdown,
      results: r.results.map(({ name, amount, handName }) => ({ player: name, amount, handName })),
    };
  });
}
