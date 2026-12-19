import {
  categoryOf,
  type Action, type HandEvent, type HandState, type RandomInt,
  applyAction, createHand, getLegalActions, totalPot, visibleEvents,
} from '@poker/engine';
import type { Card } from '@poker/engine';
import type { CardPair, HandRecordView, HistoryAction, LastAction, ReviewData, SeatView, TableSettings, TableView } from './types';

const HAND_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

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
function boardAtLastAction(hand: HandState): number {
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
  if (!int(s.startingStack) || s.startingStack < s.blinds.big * 2) throw new TableError('starting stack must be at least 2 big blinds');
  if (!int(s.turnSeconds) || s.turnSeconds < 5 || s.turnSeconds > 600) throw new TableError('turnSeconds must be 5-600');
  if (s.rebuys.mode === 'limited' && (!int(s.rebuys.max) || s.rebuys.max < 1)) throw new TableError('invalid rebuy limit');
}

export class Table {
  constructor(
    public state: TableState,
    private readonly randomInt?: RandomInt,
  ) {}

  static create(opts: { id: string; hostId: string; hostName: string; settings: TableSettings; randomInt?: RandomInt }): Table {
    validateSettings(opts.settings);
    const t = new Table(
      {
        id: opts.id,
        hostId: opts.hostId,
        settings: opts.settings,
        seats: Array.from({ length: opts.settings.maxSeats }, () => null),
        started: false,
        button: null,
        hand: null,
        handSeats: [],
        deadline: null,
        nextHandAt: null,
        handNumber: 0,
        runout: null,
        history: [],
      },
      opts.randomInt,
    );
    t.join(opts.hostId, opts.hostName, 0);
    return t;
  }

  // ---- queries -------------------------------------------------------------

  private get handActive(): boolean {
    return this.state.hand !== null && this.state.hand.street !== 'complete';
  }

  seatOf(playerId: string): number {
    return this.state.seats.findIndex((s) => s?.playerId === playerId);
  }

  private inActiveHand(playerId: string): boolean {
    return this.handActive && this.state.handSeats.some((h) => h.playerId === playerId);
  }

  // ---- commands ------------------------------------------------------------

  join(playerId: string, rawName: string, now: number, preferredSeat?: number): void {
    const existing = this.seatOf(playerId);
    if (existing !== -1) {
      this.state.seats[existing]!.connected = true;
      return;
    }
    if (this.state.banned?.includes(playerId)) throw new TableError('the host removed you from this table');
    const name = rawName.trim().slice(0, 20);
    if (!name) throw new TableError('name required');
    let idx = preferredSeat ?? -1;
    if (idx < 0 || idx >= this.state.seats.length || this.state.seats[idx]) idx = this.state.seats.findIndex((s) => s === null);
    if (idx === -1) throw new TableError('table is full');
    this.state.seats[idx] = {
      playerId, name, stack: this.state.settings.startingStack, connected: true, rebuysUsed: 0, leaving: false,
    };
    this.scheduleIfIdle(now);
  }

  setConnected(playerId: string, connected: boolean): void {
    const i = this.seatOf(playerId);
    if (i !== -1) this.state.seats[i]!.connected = connected;
  }

  leave(playerId: string, now: number): void {
    const i = this.seatOf(playerId);
    if (i === -1) return;
    const seat = this.state.seats[i]!;
    if (this.inActiveHand(playerId)) {
      seat.leaving = true;
      this.afterChange(now);
    } else {
      this.state.seats[i] = null;
    }
    if (this.state.hostId === playerId) {
      const next = this.state.seats.find((s) => s && !s.leaving);
      if (next) this.state.hostId = next.playerId;
    }
  }

  /** Host only: remove a player. Mid-hand they auto-fold and leave when it ends; they cannot sit again. */
  kick(hostId: string, seatIndex: number, now: number): void {
    if (hostId !== this.state.hostId) throw new TableError('only the host can remove players');
    const seat = this.state.seats[seatIndex];
    if (!seat) throw new TableError('no player in that seat');
    if (seat.playerId === hostId) throw new TableError('you cannot remove yourself; use Leave table');
    (this.state.banned ??= []).push(seat.playerId);
    this.leave(seat.playerId, now);
  }

  /**
   * Host only: change the table rules at any time. A hand already being played keeps the blinds it
   * started with; blinds, refills, timer and the starting stack apply from the next hand. Current
   * stacks are never touched.
   */
  updateSettings(hostId: string, next: TableSettings, now: number): void {
    if (hostId !== this.state.hostId) throw new TableError('only the host can change settings');
    validateSettings(next);
    const seats = this.state.seats;
    if (next.maxSeats < seats.length) {
      const taken = seats.map((x, i) => (x ? i + 1 : 0)).filter((n) => n > next.maxSeats);
      if (taken.length) throw new TableError(`seat ${taken[0]} is occupied: remove that player or keep at least ${Math.max(...taken)} seats`);
      seats.length = next.maxSeats;
    } else {
      while (seats.length < next.maxSeats) seats.push(null);
    }
    this.state.settings = next;
    this.scheduleIfIdle(now);
  }

  startGame(playerId: string, now: number): void {
    if (playerId !== this.state.hostId) throw new TableError('only the host can start the game');
    if (this.state.started) throw new TableError('game already started');
    if (this.funded().length < 2) throw new TableError('need at least 2 players');
    this.state.started = true;
    this.startHand(now);
  }

  act(playerId: string, action: Action, now: number): void {
    const hand = this.state.hand;
    if (!this.handActive || !hand || hand.toAct === null) throw new TableError('no hand in progress');
    const info = this.state.handSeats[hand.toAct]!;
    if (info.playerId !== playerId) throw new TableError('not your turn');
    this.state.hand = applyAction(hand, action);
    this.afterChange(now);
  }

  rebuy(playerId: string, now: number): void {
    const i = this.seatOf(playerId);
    if (i === -1) throw new TableError('not seated');
    const seat = this.state.seats[i]!;
    const rule = this.state.settings.rebuys;
    if (rule.mode === 'off') throw new TableError('rebuys are disabled');
    if (rule.mode === 'limited' && seat.rebuysUsed >= rule.max) throw new TableError('rebuy limit reached');
    if (this.inActiveHand(playerId) || this.state.runout) throw new TableError('wait until the hand is over');
    if (seat.stack >= this.state.settings.startingStack) throw new TableError('stack is already full');
    seat.stack = this.state.settings.startingStack;
    seat.rebuysUsed++;
    this.scheduleIfIdle(now);
  }

  /** Drive timers. Returns true if state changed. Call at or after `nextWakeup()`. */
  tick(now: number): boolean {
    const s = this.state;
    if (s.runout && now >= s.runout.nextAt) {
      const r = s.runout;
      if (r.shown >= 5) {
        s.runout = null;
        this.archive();
        s.nextHandAt = s.started ? now + NEXT_HAND_DELAY_MS : null;
      } else {
        r.shown = r.shown === 0 ? 3 : r.shown + 1;
        r.nextAt = now + (r.shown === 5 ? RUNOUT_FIRST_DELAY_MS : RUNOUT_STEP_DELAY_MS);
      }
      return true;
    }
    if (this.handActive && s.deadline !== null && now >= s.deadline) {
      const legal = getLegalActions(s.hand!)!;
      this.state.hand = applyAction(s.hand!, legal.canCheck ? { type: 'check' } : { type: 'fold' });
      this.afterChange(now);
      return true;
    }
    if (!this.handActive && s.started && s.nextHandAt !== null && now >= s.nextHandAt) {
      s.nextHandAt = null;
      this.startHand(now);
      return true;
    }
    return false;
  }

  /** Earliest time `tick` has work to do, or null. */
  nextWakeup(): number | null {
    const s = this.state;
    if (s.runout) return s.runout.nextAt;
    const t = this.handActive ? s.deadline : s.nextHandAt;
    return t ?? null;
  }

  /** Voluntarily show cards after a hand (folders and uncontested winners). */
  showCards(playerId: string, cards: number[]): void {
    const s = this.state;
    const hand = s.hand;
    if (!hand || hand.street !== 'complete' || s.runout) throw new TableError('cards can only be shown after the hand ends');
    const h = s.handSeats.findIndex((x) => x.playerId === playerId);
    if (h === -1) throw new TableError('you were not in this hand');
    if (hand.result?.showdown && !hand.seats[h]!.folded) throw new TableError('your cards are already shown');
    const idx = [...new Set(cards)].filter((i) => i === 0 || i === 1);
    if (idx.length === 0) throw new TableError('choose a card to show');
    const rec = s.history?.at(-1);
    if (!rec || rec.number !== s.handNumber) throw new TableError('hand is not available');
    rec.shown[playerId] = [...new Set([...(rec.shown[playerId] ?? []), ...idx])].sort();
  }

  /** Finished hands as `playerId` may see them, newest first. */
  historyFor(playerId: string): HandRecordView[] {
    return [...(this.state.history ?? [])].reverse().map((r) => {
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

  private archive(): void {
    const s = this.state;
    const hand = s.hand;
    if (!hand || hand.street !== 'complete') return;
    const names = s.handSeats.map((h) => h.name);
    let street: HistoryAction['street'] = 'preflop';
    let start: { id: string; stack: number }[] = [];
    const rec: HandRecord = {
      number: s.handNumber, blinds: s.settings.blinds, players: [], blindsPosted: [], actions: [], board: [],
      showdown: hand.result?.showdown ?? false, results: [], shown: {},
    };
    const scores = new Map<number, number>();
    const won = new Map<number, number>();
    for (const e of hand.events) {
      if (e.type === 'hand-start') {
        start = e.seats;
        rec.blinds = e.blinds; // the settings may have changed since this hand began
      }
      else if (e.type === 'post-blind') rec.blindsPosted.push({ player: names[e.seat]!, kind: e.blind, amount: e.amount });
      else if (e.type === 'board') {
        street = e.street;
        rec.board.push(...e.cards);
      } else if (e.type === 'action')
        rec.actions.push({ street, player: names[e.seat]!, action: e.action, amount: e.amount, to: e.to, allIn: e.allIn });
      else if (e.type === 'showdown') scores.set(e.seat, e.score);
      else if (e.type === 'award') won.set(e.seat, (won.get(e.seat) ?? 0) + e.amount);
    }
    rec.players = hand.seats.map((hs, i) => ({ id: hs.id, name: names[i]!, stack: start[i]?.stack ?? 0, hole: hs.hole, folded: hs.folded }));
    rec.results = [...won].map(([seat, amount]) => ({
      id: hand.seats[seat]!.id, name: names[seat]!, amount,
      handName: scores.has(seat) ? HAND_NAMES[categoryOf(scores.get(seat)!)]! : null,
    }));
    s.history = [...(s.history ?? []), rec].slice(-HISTORY_LIMIT);
  }

  // ---- internals -----------------------------------------------------------

  private funded(): number[] {
    const out: number[] = [];
    this.state.seats.forEach((s, i) => {
      if (s && !s.leaving && s.stack > 0) out.push(i);
    });
    return out;
  }

  private scheduleIfIdle(now: number): void {
    const s = this.state;
    if (s.started && !this.handActive && !s.runout && s.nextHandAt === null && this.funded().length >= 2) s.nextHandAt = now + 1000;
  }

  private startHand(now: number): void {
    const s = this.state;
    s.seats = s.seats.map((x) => (x && x.leaving ? null : x));
    const funded = this.funded();
    if (funded.length < 2) {
      s.hand = null;
      s.handSeats = [];
      s.deadline = null;
      return;
    }
    const prev = s.button ?? -1;
    const button = funded.find((i) => i > prev) ?? funded[0]!;
    const players = funded.map((i) => ({ id: s.seats[i]!.playerId, stack: s.seats[i]!.stack }));
    s.button = button;
    s.handSeats = funded.map((i) => ({ seat: i, playerId: s.seats[i]!.playerId, name: s.seats[i]!.name }));
    s.hand = createHand({
      players,
      button: funded.indexOf(button),
      blinds: s.settings.blinds,
      ...(this.randomInt ? { randomInt: this.randomInt } : {}),
    });
    s.handNumber++;
    s.runout = null;
    this.afterChange(now);
  }

  private afterChange(now: number): void {
    const s = this.state;
    // Players who left mid-hand fold automatically on their turn.
    while (s.hand && s.hand.toAct !== null) {
      const info = s.handSeats[s.hand.toAct]!;
      const seat = s.seats[info.seat];
      if (seat && seat.playerId === info.playerId && seat.leaving) s.hand = applyAction(s.hand, { type: 'fold' });
      else break;
    }
    const hand = s.hand;
    if (!hand) return;
    if (hand.street === 'complete') {
      hand.seats.forEach((hs, h) => {
        const info = s.handSeats[h]!;
        const seat = s.seats[info.seat];
        if (seat && seat.playerId === info.playerId) seat.stack = hs.stack;
      });
      s.seats = s.seats.map((x) => (x && x.leaving ? null : x));
      s.deadline = null;
      const shown = boardAtLastAction(hand);
      if (hand.result?.showdown && hand.board.length > shown) {
        // Everyone is all-in: reveal the remaining board slowly before announcing the result.
        s.runout = { shown, nextAt: now + RUNOUT_FIRST_DELAY_MS };
        s.nextHandAt = null;
      } else {
        s.nextHandAt = s.started ? now + NEXT_HAND_DELAY_MS : null;
        this.archive();
      }
    } else {
      s.deadline = now + s.settings.turnSeconds * 1000;
      s.nextHandAt = null;
    }
  }

  // ---- views ---------------------------------------------------------------

  /** Per-player view; `playerId` null for spectators. Never leaks others' hidden cards. */
  viewFor(playerId: string | null): TableView {
    const s = this.state;
    const hand = s.hand;
    const you = playerId ? this.seatOf(playerId) : -1;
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
        else if (publicIdx.length) cards = [publicIdx.includes(0) ? hs.hole[0] : null, publicIdx.includes(1) ? hs.hole[1] : null];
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
        handName: !revealing && revealed && showdown && h !== -1 && handScores.has(h) ? HAND_NAMES[categoryOf(handScores.get(h)!)]! : null,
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
      phase: !s.started ? 'lobby' : this.handActive || revealing ? 'hand' : 'between-hands',
      handNumber: s.handNumber,
      seats,
      board: hand ? (revealing ? hand.board.slice(0, s.runout!.shown) : [...hand.board]) : [],
      pot: hand && (hand.street !== 'complete' || revealing) ? totalPot(hand) : 0,
      street: hand ? hand.street : null,
      toAct,
      deadline: s.deadline,
      you: you === -1 ? null : you,
      reviewReady: playerId !== null && this.reviewReady(playerId),
      legal,
      result,
    };
  }

  /** True when `playerId`'s part in the current/last hand is over, so a review may be shown. */
  reviewReady(playerId: string): boolean {
    const s = this.state;
    const hand = s.hand;
    const h = s.handSeats.findIndex((x) => x.playerId === playerId);
    if (!hand || h === -1) return false;
    return hand.seats[h]!.folded || (hand.street === 'complete' && !s.runout);
  }

  /**
   * Data for the post-hand review. Contains only what this player could see, and for a player
   * who folded it stops at their fold, so nothing that happens afterwards can influence it.
   */
  reviewDataFor(playerId: string): ReviewData | null {
    if (!this.reviewReady(playerId)) return null;
    const s = this.state;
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
  eventsFor(playerId: string): HandEvent[] {
    const h = this.state.handSeats.findIndex((x) => x.playerId === playerId);
    return this.state.hand && h !== -1 ? visibleEvents(this.state.hand, h) : [];
  }
}
