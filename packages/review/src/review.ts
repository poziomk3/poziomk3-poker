import { type Card, type HandEvent, cardId, categoryOf } from '@poker/engine';
import { classOfIds } from './hands';
import { equity, mulberry32 } from './equity';
import { type Combo, boardRange, handPercentile, preflopRange } from './ranges';

export type ReviewStreet = 'preflop' | 'flop' | 'turn' | 'river';
export type Verdict = 'good' | 'close' | 'mistake' | 'info';

export interface ReviewInput {
  /** Events this player is allowed to see, ending when their involvement in the hand ended. */
  events: HandEvent[];
  heroSeat: number;
  names: string[];
}

export interface Assumption {
  name: string;
  percent: number;
  text: string;
}

export interface DecisionReview {
  street: ReviewStreet;
  board: Card[];
  hole: [Card, Card];
  position: string;
  action: { type: 'fold' | 'check' | 'call' | 'raise'; amount: number; to: number; allIn: boolean };
  pot: number;
  toCall: number;
  /** Equity needed to break even on a call, 0-1 (null when nothing to call). */
  requiredEquity: number | null;
  /** Hero equity against the assumed opponent ranges, 0-1. */
  equity: number | null;
  assumptions: Assumption[];
  /** Expected value of calling, in big blinds (null when not facing a bet). */
  evCall: number | null;
  /** Big blinds lost versus the best of fold/call (0 when the choice was fine or not rated). */
  evLoss: number;
  verdict: Verdict;
  headline: string;
  /** One short sentence: what the numbers mean for this decision. */
  takeaway: string;
  /** Key numbers, shown as tiles. */
  stats: Stat[];
  /** Caveats and method, shown collapsed. */
  notes: string[];
}

export interface Stat {
  label: string;
  value: string;
  tone?: 'good' | 'bad';
}

export interface ShowdownReview {
  opponents: { name: string; cards: [Card, Card]; handName: string; startingHand: string; topPercent: number }[];
  /** Hero equity against the hands that were actually shown, at each street reached. */
  equityByStreet: { street: ReviewStreet; equity: number }[];
}

export interface HandReview {
  hole: [Card, Card];
  decisions: DecisionReview[];
  showdown: ShowdownReview | null;
  summary: Record<Verdict, number>;
}

export interface ReviewOptions {
  samples?: number;
  seed?: number;
}

const HAND_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)} bb`;
const STREET_BY_BOARD: Record<number, ReviewStreet> = { 0: 'preflop', 3: 'flop', 4: 'turn', 5: 'river' };

/** Rough share of hands that are a standard open for a given number of players still to act. */
function openPercent(behind: number, players: number): number {
  if (players === 2) return 80;
  return ({ 1: 40, 2: 45, 3: 27, 4: 19, 5: 15, 6: 12, 7: 10, 8: 8 } as Record<number, number>)[behind] ?? 8;
}

function positionName(seat: number, button: number, n: number): string {
  if (n === 2) return seat === button ? 'SB/BTN' : 'BB';
  const off = (seat - button + n) % n;
  if (off === 0) return 'BTN';
  if (off === 1) return 'SB';
  if (off === 2) return 'BB';
  const names: Record<number, string[]> = {
    1: ['CO'], 2: ['HJ', 'CO'], 3: ['UTG', 'HJ', 'CO'], 4: ['UTG', 'LJ', 'HJ', 'CO'],
    5: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO'], 6: ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO'],
  };
  return names[n - 3]?.[off - 3] ?? 'MP';
}

interface SeatInfo {
  /** Last voluntary action on the current street. */
  last: { type: 'check' | 'call' | 'raise'; to: number; potBefore: number; overBet: boolean } | null;
  /** Preflop: made the most recent raise / only called. */
  preflopRole: 'raise' | 'call' | null;
  acted: boolean;
}

export function reviewHand(input: ReviewInput, opts: ReviewOptions = {}): HandReview {
  const rng = mulberry32(opts.seed ?? 1);
  const samples = opts.samples ?? 2500;
  const { events, heroSeat: hero, names } = input;
  const start = events.find((e) => e.type === 'hand-start');
  const holeEv = events.find((e) => e.type === 'deal-hole' && e.seat === hero);
  if (!start || start.type !== 'hand-start' || !holeEv || holeEv.type !== 'deal-hole') throw new Error('incomplete hand data');

  const n = start.seats.length;
  const bb = start.blinds.big;
  const hole = holeEv.cards;
  const holeIds: Combo = [cardId(hole[0]), cardId(hole[1])];

  const stack = start.seats.map((s) => s.stack);
  const bet = new Array<number>(n).fill(0);
  const folded = new Array<boolean>(n).fill(false);
  const info: SeatInfo[] = Array.from({ length: n }, () => ({ last: null, preflopRole: null, acted: false }));
  let board: Card[] = [];
  let street: ReviewStreet = 'preflop';
  let currentBet = 0;
  let raises = 0;
  let limps = 0;
  let pot = 0;
  const decisions: DecisionReview[] = [];
  const shown: { seat: number; cards: [Card, Card]; score: number }[] = [];
  const pay = (seat: number, amount: number) => {
    stack[seat]! -= amount;
    bet[seat]! += amount;
    pot += amount;
  };

  for (const e of events) {
    if (e.type === 'post-blind') {
      pay(e.seat, e.amount);
      currentBet = Math.max(currentBet, bet[e.seat]!);
    } else if (e.type === 'board') {
      street = e.street;
      board = [...board, ...e.cards];
      bet.fill(0);
      currentBet = 0;
      for (const s of info) {
        s.last = null;
        s.acted = false;
      }
    } else if (e.type === 'showdown') {
      shown.push({ seat: e.seat, cards: e.cards, score: e.score });
    } else if (e.type === 'action') {
      if (e.seat === hero) {
        decisions.push(
          evaluate({
            street, board, hole, holeIds, bb, pot, bet, currentBet, stack, folded, info, raises, limps, start, hero, names,
            action: { type: e.action, amount: e.amount, to: e.to, allIn: e.allIn }, rng, samples,
          }),
        );
        if (e.action === 'fold') break;
      }
      const potBefore = pot;
      const s = info[e.seat]!;
      s.acted = true;
      if (e.action === 'fold') folded[e.seat] = true;
      else if (e.action === 'check') s.last = { type: 'check', to: bet[e.seat]!, potBefore, overBet: false };
      else if (e.action === 'call') {
        pay(e.seat, e.amount);
        s.last = { type: 'call', to: bet[e.seat]!, potBefore, overBet: false };
        if (street === 'preflop') {
          if (raises === 0) limps++;
          s.preflopRole = 'call';
        }
      } else {
        const facing = currentBet > 0;
        pay(e.seat, e.amount);
        currentBet = Math.max(currentBet, bet[e.seat]!);
        s.last = { type: 'raise', to: bet[e.seat]!, potBefore, overBet: facing };
        if (street === 'preflop') {
          raises++;
          s.preflopRole = 'raise';
        }
      }
    }
  }

  const summary: Record<Verdict, number> = { good: 0, close: 0, mistake: 0, info: 0 };
  for (const d of decisions) summary[d.verdict]++;

  // Showdown: compare with what opponents really held (allowed: the hands were revealed to hero).
  let showdown: ShowdownReview | null = null;
  const mine = shown.find((s) => s.seat === hero);
  const theirs = shown.filter((s) => s.seat !== hero);
  if (mine && theirs.length) {
    const oppRanges: Combo[][] = theirs.map((s) => [[cardId(s.cards[0]), cardId(s.cards[1])] as Combo]);
    const boardIds = board.map(cardId);
    const equityByStreet: ShowdownReview['equityByStreet'] = [];
    for (const len of [0, 3, 4, 5]) {
      if (len > boardIds.length) break;
      equityByStreet.push({ street: STREET_BY_BOARD[len]!, equity: equity(holeIds, boardIds.slice(0, len), oppRanges, Math.min(samples, 1500), rng) });
    }
    showdown = {
      opponents: theirs.map((s) => {
        const a = cardId(s.cards[0]);
        const b = cardId(s.cards[1]);
        return { name: names[s.seat] ?? 'Opponent', cards: s.cards, handName: HAND_NAMES[categoryOf(s.score)]!, startingHand: classOfIds(a, b), topPercent: Math.round(handPercentile(a, b)) };
      }),
      equityByStreet,
    };
  }
  return { hole, decisions, showdown, summary };
}

interface Ctx {
  street: ReviewStreet;
  board: Card[];
  hole: [Card, Card];
  holeIds: Combo;
  bb: number;
  pot: number;
  bet: number[];
  currentBet: number;
  stack: number[];
  folded: boolean[];
  info: SeatInfo[];
  raises: number;
  limps: number;
  start: Extract<HandEvent, { type: 'hand-start' }>;
  hero: number;
  names: string[];
  action: DecisionReview['action'];
  rng: () => number;
  samples: number;
}

/** What we assume about one opponent's holding from how they acted. Deliberately simple and shown to the user. */
function assume(c: Ctx, seat: number): Assumption {
  const name = c.names[seat] ?? `Seat ${seat + 1}`;
  const s = c.info[seat]!;
  if (c.street === 'preflop') {
    const stackLeft = c.stack[seat]!;
    if (s.last?.type === 'raise' || s.preflopRole === 'raise') {
      if (s.last?.type === 'raise' || !s.last) {
        let p = c.raises <= 1 ? 24 : c.raises === 2 ? 9 : 4;
        if (c.raises <= 1 && s.last && s.last.to >= 4.5 * c.bb) p = Math.round(p * 0.8);
        if (stackLeft === 0 && c.raises <= 1) p = Math.min(p, 16);
        return { name, percent: p, text: `${name} raised: top ${p}% of hands` };
      }
    }
    if (s.preflopRole === 'call') {
      const p = c.raises >= 2 ? 12 : 30;
      return { name, percent: p, text: `${name} called: top ${p}%` };
    }
    const p = c.raises >= 1 ? 40 : 60;
    return { name, percent: p, text: `${name} has not acted: top ${p}% assumed` };
  }
  const l = s.last;
  if (l?.type === 'raise') {
    const size = l.to / Math.max(l.potBefore, 1);
    let p = size <= 0.4 ? 58 : size <= 0.75 ? 45 : size <= 1.2 ? 33 : 22;
    if (l.overBet) p = Math.round(p * 0.65);
    return { name, percent: p, text: `${name} ${l.overBet ? 'raised' : 'bet'} ${Math.round(size * 100)}% pot: top ${p}%` };
  }
  if (l?.type === 'call') return { name, percent: 50, text: `${name} called: top 50%` };
  return { name, percent: 70, text: `${name} showed no strength: top 70%` };
}

function evaluate(c: Ctx): DecisionReview {
  const { hero, bb, action } = c;
  const n = c.start.seats.length;
  const heroBet = c.bet[hero]!;
  const heroStack = c.stack[hero]!;
  const toCallFull = Math.max(0, c.currentBet - heroBet);
  const callEff = Math.min(toCallFull, heroStack);
  const potEff = c.pot - (toCallFull - callEff);
  const facing = toCallFull > 0;
  const live = c.folded.map((f, i) => (!f && i !== hero ? i : -1)).filter((i) => i >= 0);
  const position = positionName(hero, c.start.button, n);
  const assumptions = live.map((i) => assume(c, i));

  const dead = new Set<number>([...c.holeIds, ...c.board.map(cardId)]);
  const boardIds = c.board.map(cardId);
  const ranges = assumptions.map((a) => (c.street === 'preflop' ? preflopRange(a.percent, dead) : boardRange(boardIds, dead, a.percent, c.rng)));
  const eq = live.length ? equity(c.holeIds, boardIds, ranges, c.samples, c.rng) : 1;

  const base = {
    street: c.street, board: [...c.board], hole: c.hole, position, action, pot: c.pot, toCall: callEff,
    assumptions, equity: live.length ? eq : null,
  };
  const bbs = (chips: number) => `${(chips / bb).toFixed(1)} bb`;

  // ---- Preflop, first to voluntarily enter the pot ----------------------------------------
  const heroIsBB = hero === c.start.bigBlindSeat;
  if (c.street === 'preflop' && c.raises === 0 && c.limps === 0 && !heroIsBB) {
    const behind = c.info.filter((s, i) => i !== hero && !c.folded[i] && !s.acted).length;
    const open = openPercent(behind, n);
    const q = handPercentile(c.holeIds[0], c.holeIds[1]);
    const handName = classOfIds(c.holeIds[0], c.holeIds[1]);
    let verdict: Verdict;
    let headline: string;
    let takeaway: string;
    if (action.type === 'fold') {
      verdict = q <= open * 0.75 ? 'mistake' : q <= open * 1.1 ? 'close' : 'good';
      headline = verdict === 'mistake' ? `Folding ${handName} here is too tight` : verdict === 'close' ? `Borderline fold with ${handName}` : `Fold is fine with ${handName}`;
      takeaway = verdict === 'mistake' ? 'This hand is well inside a standard opening range.' : verdict === 'close' ? 'Right on the edge of a standard opening range.' : 'This hand is outside a standard opening range.';
    } else if (action.type === 'raise' && action.to > 5 * bb) {
      verdict = 'info';
      headline = action.allIn ? `${handName} shoved first in` : `Oversized open with ${handName}`;
      takeaway = `Raising to ${(action.to / bb).toFixed(0)} bb is much bigger than a standard 2-3 bb open, so the range guide does not apply.`;
    } else if (action.type === 'raise') {
      verdict = q <= open * 1.25 ? 'good' : q <= open * 1.7 ? 'close' : 'mistake';
      headline = verdict === 'good' ? `Opening ${handName} is standard` : verdict === 'close' ? `Slightly loose open with ${handName}` : `${handName} is too weak to open from here`;
      takeaway = verdict === 'good' ? 'Within a standard opening range.' : verdict === 'close' ? 'A little wider than a standard opening range.' : 'Well outside a standard opening range.';
    } else {
      verdict = 'close';
      headline = `Open-limping ${handName}`;
      takeaway = 'Limping is rarely best: raising or folding usually does better.';
    }
    const inRange = q <= open;
    return {
      ...base, equity: null, assumptions: [], requiredEquity: null, evCall: null, evLoss: 0, verdict, headline, takeaway,
      stats: [
        { label: `Your hand (${handName})`, value: `top ${Math.round(q)}%`, tone: inRange ? 'good' : 'bad' },
        { label: `Standard open from ${position}`, value: `top ${open}%` },
        { label: 'Players left to act', value: String(behind) },
      ],
      notes: ['Rule of thumb for this position, not solver output.'],
    };
  }

  // ---- Facing a bet or raise: fold/call are rated with pot odds against the assumed range --
  if (facing) {
    const required = callEff / (potEff + callEff);
    const realization = callEff >= heroStack ? 1 : 0.92; // equity is not fully realised when we are not all-in
    const evCall = eq * realization * (potEff + callEff) - callEff;
    const evCallBB = evCall / bb;
    const sharedNotes = [...(realization < 1 ? ['Equity is discounted 8% because you are not all-in.'] : []), 'Opponent ranges are estimated from the betting, not known.'];
    if (action.type === 'raise') {
      const callRanges = assumptions.map((a) => (c.street === 'preflop' ? preflopRange(a.percent * 0.5, dead) : boardRange(boardIds, dead, a.percent * 0.5, c.rng)));
      const eqCalled = equity(c.holeIds, boardIds, callRanges, Math.min(c.samples, 1500), c.rng);
      const extra = Math.max(0, action.amount - callEff);
      const foldNeeded = action.amount / (c.pot + action.amount);
      const value = eqCalled >= 0.5;
      return {
        ...base, requiredEquity: required, evCall: evCallBB, evLoss: 0, verdict: 'info',
        headline: value ? 'Raise for value' : 'Raise that relies on folds',
        takeaway: value ? 'A reasonable value raise.' : `Raising ${bbs(extra)} more only profits if opponents fold often (a pure bluff needs about ${pct(foldNeeded)} folds).`,
        stats: [
          { label: 'Your equity', value: pct(eq) },
          { label: 'If called by the stronger half', value: pct(eqCalled), tone: value ? 'good' : 'bad' },
          { label: 'Just calling would be', value: signed(evCallBB), tone: evCallBB >= 0 ? 'good' : 'bad' },
        ],
        notes: sharedNotes,
      };
    }
    const margin = Math.abs(eq * realization - required);
    const chosen = action.type === 'fold' ? 0 : evCall;
    const best = Math.max(0, evCall);
    const lossBB = (best - chosen) / bb;
    const verdict: Verdict = lossBB < 0.15 || margin < 0.02 ? 'good' : lossBB < 0.8 || margin < 0.05 ? 'close' : 'mistake';
    const word = action.type === 'fold' ? 'Fold' : 'Call';
    const headline =
      verdict === 'good' ? `${word} was correct`
      : verdict === 'close' ? `Close decision: ${action.type === 'fold' ? 'a call' : 'a fold'} was about as good`
      : action.type === 'fold' ? `Folding cost about ${bbs(best)}` : `Calling lost about ${bbs(-evCall)}`;
    const takeaway =
      action.type === 'fold'
        ? evCall > 0 ? `Calling would have made about ${signed(evCallBB)}.` : `Folding avoids a call worth ${signed(evCallBB)}.`
        : evCall >= 0 ? `Calling made about ${signed(evCallBB)}.` : `Calling was worth about ${signed(evCallBB)}.`;
    return {
      ...base, requiredEquity: required, evCall: evCallBB, evLoss: verdict === 'good' ? 0 : lossBB, verdict, headline, takeaway,
      stats: [
        { label: 'Equity needed', value: pct(required) },
        { label: 'Your equity', value: pct(eq), tone: eq * realization >= required ? 'good' : 'bad' },
        { label: 'Pot odds', value: `${callEff} to win ${potEff}` },
        { label: 'EV of calling', value: signed(evCallBB), tone: evCall >= 0 ? 'good' : 'bad' },
      ],
      notes: sharedNotes,
    };
  }

  // ---- Nothing to call: checks and bets are informational --------------------------------
  const cappedEq = eq;
  if (action.type === 'check') {
    const strong = cappedEq >= 0.7;
    const weak = cappedEq <= 0.3;
    return {
      ...base, requiredEquity: null, evCall: null, evLoss: 0, verdict: 'info',
      headline: strong ? 'Checked a strong hand' : weak ? 'Check with a weak hand' : 'Check',
      takeaway: strong ? 'Betting for value usually wins more here, unless you are slow-playing on purpose.' : weak ? 'Taking the free card is fine.' : 'A reasonable spot to keep the pot small.',
      stats: [{ label: 'Your equity', value: pct(cappedEq), tone: strong ? 'good' : weak ? 'bad' : undefined }],
      notes: ['Opponent ranges are estimated from the betting, not known.'],
    };
  }
  const foldNeeded = action.amount / (c.pot + action.amount);
  return {
    ...base, requiredEquity: null, evCall: null, evLoss: 0, verdict: 'info',
    headline: cappedEq >= 0.6 ? 'Value bet' : cappedEq <= 0.3 ? 'Bluff' : 'Semi-bluff or thin value',
    takeaway: cappedEq >= 0.6 ? 'You are ahead of the range that calls.' : cappedEq <= 0.3 ? `Needs about ${pct(foldNeeded)} folds to break even.` : 'Wins by folds now and has some equity when called.',
    stats: [
      { label: 'Bet', value: `${action.amount} into ${c.pot}` },
      { label: 'Break-even folds', value: pct(foldNeeded) },
      { label: 'Equity if called', value: pct(cappedEq), tone: cappedEq >= 0.5 ? 'good' : undefined },
    ],
    notes: ['Break-even folds assumes you have no equity when called.', 'Opponent ranges are estimated from the betting, not known.'],
  };
}
