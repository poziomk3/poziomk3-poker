import {
  type Action,
  type HandEvent,
  type RandomInt,
  applyAction,
  categoryOf,
  createHand,
  getLegalActions,
} from '@poker/engine';
import {
  HAND_NAMES,
  HISTORY_LIMIT,
  NEXT_HAND_DELAY_MS,
  RUNOUT_FIRST_DELAY_MS,
  RUNOUT_STEP_DELAY_MS,
  type HandRecord,
  TableError,
  type TableState,
  boardAtLastAction,
  validateSettings,
} from './state';
import type { HandRecordView, HistoryAction, ReviewData, TableSettings, TableView } from './types';
import {
  buildHistory,
  buildReviewData,
  buildView,
  isHandActive,
  isReviewReady,
  seatIndex,
  visibleEventsFor,
} from './views';

export * from './state';

export class Table {
  constructor(
    public state: TableState,
    private readonly randomInt?: RandomInt,
  ) {}

  static create(opts: {
    id: string;
    hostId: string;
    hostName: string;
    settings: TableSettings;
    randomInt?: RandomInt;
  }): Table {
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
    return isHandActive(this.state);
  }

  seatOf(playerId: string): number {
    return seatIndex(this.state, playerId);
  }

  private inActiveHand(playerId: string): boolean {
    return this.handActive && this.state.handSeats.some((h) => h.playerId === playerId);
  }

  // ---- commands ------------------------------------------------------------

  join(playerId: string, rawName: string, now: number, preferredSeat?: number): void {
    const existing = this.seatOf(playerId);
    if (existing !== -1) {
      this.state.seats[existing]!.connected = true;
      this.rename(playerId, rawName);
      this.scheduleIfIdle(now);
      return;
    }
    if (this.state.banned?.includes(playerId)) throw new TableError('the host removed you from this table');
    const name = rawName.trim().slice(0, 20);
    if (!name) throw new TableError('name required');
    let idx = preferredSeat ?? -1;
    if (idx < 0 || idx >= this.state.seats.length || this.state.seats[idx])
      idx = this.state.seats.findIndex((s) => s === null);
    if (idx === -1) throw new TableError('table is full');
    this.state.seats[idx] = {
      playerId,
      name,
      stack: this.state.settings.startingStack,
      connected: true,
      rebuysUsed: 0,
      leaving: false,
    };
    this.scheduleIfIdle(now);
  }

  /** Seats keep the name a player had when they sat down, so a name changed since has to be carried over. */
  rename(playerId: string, rawName: string): boolean {
    const i = this.seatOf(playerId);
    const name = rawName.trim().slice(0, 20);
    if (i === -1 || !name || this.state.seats[i]!.name === name) return false;
    this.state.seats[i]!.name = name;
    return true;
  }

  /**
   * A player (re)connected under the name their account has now. Seat and chips are kept; the seat shows the current
   * name. The hand being played keeps the names it began with, so its record does not change halfway.
   */
  connect(playerId: string, currentName: string, now: number): void {
    this.rename(playerId, currentName);
    this.setConnected(playerId, true, now);
  }

  /**
   * A player whose connection dropped keeps their seat and chips, and a hand they are already in carries on (the
   * turn clock decides for them). They are just not dealt into new hands until they are back.
   */
  setConnected(playerId: string, connected: boolean, now: number): void {
    const i = this.seatOf(playerId);
    if (i === -1) return;
    this.state.seats[i]!.connected = connected;
    if (connected) this.scheduleIfIdle(now);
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
      if (taken.length)
        throw new TableError(
          `seat ${taken[0]} is occupied: remove that player or keep at least ${Math.max(...taken)} seats`,
        );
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
    if (seat.stack > 0) throw new TableError('you can only refill when you have no chips');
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
    if (!hand || hand.street !== 'complete' || s.runout)
      throw new TableError('cards can only be shown after the hand ends');
    const h = s.handSeats.findIndex((x) => x.playerId === playerId);
    if (h === -1) throw new TableError('you were not in this hand');
    if (hand.result?.showdown && !hand.seats[h]!.folded) throw new TableError('your cards are already shown');
    const idx = [...new Set(cards)].filter((i) => i === 0 || i === 1);
    if (idx.length === 0) throw new TableError('choose a card to show');
    const rec = s.history?.at(-1);
    if (!rec || rec.number !== s.handNumber) throw new TableError('hand is not available');
    rec.shown[playerId] = [...new Set([...(rec.shown[playerId] ?? []), ...idx])].sort();
  }

  private archive(): void {
    const s = this.state;
    const hand = s.hand;
    if (!hand || hand.street !== 'complete') return;
    const names = s.handSeats.map((h) => h.name);
    let street: HistoryAction['street'] = 'preflop';
    let start: { id: string; stack: number }[] = [];
    const rec: HandRecord = {
      number: s.handNumber,
      blinds: s.settings.blinds,
      players: [],
      blindsPosted: [],
      actions: [],
      board: [],
      showdown: hand.result?.showdown ?? false,
      results: [],
      shown: {},
    };
    const scores = new Map<number, number>();
    const won = new Map<number, number>();
    for (const e of hand.events) {
      if (e.type === 'hand-start') {
        start = e.seats;
        rec.blinds = e.blinds; // the settings may have changed since this hand began
      } else if (e.type === 'post-blind')
        rec.blindsPosted.push({ player: names[e.seat]!, kind: e.blind, amount: e.amount });
      else if (e.type === 'board') {
        street = e.street;
        rec.board.push(...e.cards);
      } else if (e.type === 'action')
        rec.actions.push({
          street,
          player: names[e.seat]!,
          action: e.action,
          amount: e.amount,
          to: e.to,
          allIn: e.allIn,
        });
      else if (e.type === 'showdown') scores.set(e.seat, e.score);
      else if (e.type === 'award') won.set(e.seat, (won.get(e.seat) ?? 0) + e.amount);
    }
    rec.players = hand.seats.map((hs, i) => ({
      id: hs.id,
      name: names[i]!,
      stack: start[i]?.stack ?? 0,
      hole: hs.hole,
      folded: hs.folded,
    }));
    rec.results = [...won].map(([seat, amount]) => ({
      id: hand.seats[seat]!.id,
      name: names[seat]!,
      amount,
      handName: scores.has(seat) ? HAND_NAMES[categoryOf(scores.get(seat)!)]! : null,
    }));
    s.history = [...(s.history ?? []), rec].slice(-HISTORY_LIMIT);
  }

  // ---- internals -----------------------------------------------------------

  /** Seats that are dealt into the next hand: they have chips, are staying and are connected. */
  private funded(): number[] {
    const out: number[] = [];
    this.state.seats.forEach((s, i) => {
      if (s && !s.leaving && s.connected && s.stack > 0) out.push(i);
    });
    return out;
  }

  private scheduleIfIdle(now: number): void {
    const s = this.state;
    if (s.started && !this.handActive && !s.runout && s.nextHandAt === null && this.funded().length >= 2)
      s.nextHandAt = now + 1000;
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

  // ---- views (pure projections of the state, see views.ts) -----------------

  /** Per-player view; `playerId` null for spectators. Never leaks others' hidden cards. */
  viewFor(playerId: string | null): TableView {
    return buildView(this.state, playerId);
  }

  /** Finished hands as `playerId` may see them, newest first. */
  historyFor(playerId: string): HandRecordView[] {
    return buildHistory(this.state, playerId);
  }

  /** True when `playerId`'s part in the current/last hand is over, so a review may be shown. */
  reviewReady(playerId: string): boolean {
    return isReviewReady(this.state, playerId);
  }

  /** Data for the post-hand review: only what this player could see (see buildReviewData). */
  reviewDataFor(playerId: string): ReviewData | null {
    return buildReviewData(this.state, playerId);
  }

  /** Events of the current/last hand that `playerId` may see. */
  eventsFor(playerId: string): HandEvent[] {
    return visibleEventsFor(this.state, playerId);
  }
}
