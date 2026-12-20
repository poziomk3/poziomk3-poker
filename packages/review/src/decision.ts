import { type Card, type HandEvent, cardId } from '@poker/engine';
import { equity } from './equity';
import { classOfIds } from './hands';
import { type Combo, boardRange, handPercentile, preflopRange } from './ranges';
import type { Assumption, DecisionReview, ReviewStreet, Verdict } from './types';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(1)} bb`;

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
    1: ['CO'],
    2: ['HJ', 'CO'],
    3: ['UTG', 'HJ', 'CO'],
    4: ['UTG', 'LJ', 'HJ', 'CO'],
    5: ['UTG', 'UTG+1', 'LJ', 'HJ', 'CO'],
    6: ['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO'],
  };
  return names[n - 3]?.[off - 3] ?? 'MP';
}

export interface SeatInfo {
  /** Last voluntary action on the current street. */
  last: { type: 'check' | 'call' | 'raise'; to: number; potBefore: number; overBet: boolean } | null;
  /** Preflop: made the most recent raise / only called. */
  preflopRole: 'raise' | 'call' | null;
  acted: boolean;
}

export interface Ctx {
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
    return {
      name,
      percent: p,
      text: `${name} ${l.overBet ? 'raised' : 'bet'} ${Math.round(size * 100)}% pot: top ${p}%`,
    };
  }
  if (l?.type === 'call') return { name, percent: 50, text: `${name} called: top 50%` };
  return { name, percent: 70, text: `${name} showed no strength: top 70%` };
}

export function evaluate(c: Ctx): DecisionReview {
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
  const ranges = assumptions.map((a) =>
    c.street === 'preflop' ? preflopRange(a.percent, dead) : boardRange(boardIds, dead, a.percent, c.rng),
  );
  const eq = live.length ? equity(c.holeIds, boardIds, ranges, c.samples, c.rng) : 1;

  const base = {
    street: c.street,
    board: [...c.board],
    hole: c.hole,
    position,
    action,
    pot: c.pot,
    toCall: callEff,
    assumptions,
    equity: live.length ? eq : null,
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
      headline =
        verdict === 'mistake'
          ? `Folding ${handName} here is too tight`
          : verdict === 'close'
            ? `Borderline fold with ${handName}`
            : `Fold is fine with ${handName}`;
      takeaway =
        verdict === 'mistake'
          ? 'This hand is well inside a standard opening range.'
          : verdict === 'close'
            ? 'Right on the edge of a standard opening range.'
            : 'This hand is outside a standard opening range.';
    } else if (action.type === 'raise' && action.to > 5 * bb) {
      verdict = 'info';
      headline = action.allIn ? `${handName} shoved first in` : `Oversized open with ${handName}`;
      takeaway = `Raising to ${(action.to / bb).toFixed(0)} bb is much bigger than a standard 2-3 bb open, so the range guide does not apply.`;
    } else if (action.type === 'raise') {
      verdict = q <= open * 1.25 ? 'good' : q <= open * 1.7 ? 'close' : 'mistake';
      headline =
        verdict === 'good'
          ? `Opening ${handName} is standard`
          : verdict === 'close'
            ? `Slightly loose open with ${handName}`
            : `${handName} is too weak to open from here`;
      takeaway =
        verdict === 'good'
          ? 'Within a standard opening range.'
          : verdict === 'close'
            ? 'A little wider than a standard opening range.'
            : 'Well outside a standard opening range.';
    } else {
      verdict = 'close';
      headline = `Open-limping ${handName}`;
      takeaway = 'Limping is rarely best: raising or folding usually does better.';
    }
    const inRange = q <= open;
    return {
      ...base,
      equity: null,
      assumptions: [],
      requiredEquity: null,
      evCall: null,
      evLoss: 0,
      verdict,
      headline,
      takeaway,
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
    const sharedNotes = [
      ...(realization < 1 ? ['Equity is discounted 8% because you are not all-in.'] : []),
      'Opponent ranges are estimated from the betting, not known.',
    ];
    if (action.type === 'raise') {
      const callRanges = assumptions.map((a) =>
        c.street === 'preflop'
          ? preflopRange(a.percent * 0.5, dead)
          : boardRange(boardIds, dead, a.percent * 0.5, c.rng),
      );
      const eqCalled = equity(c.holeIds, boardIds, callRanges, Math.min(c.samples, 1500), c.rng);
      const extra = Math.max(0, action.amount - callEff);
      const foldNeeded = action.amount / (c.pot + action.amount);
      const value = eqCalled >= 0.5;
      return {
        ...base,
        requiredEquity: required,
        evCall: evCallBB,
        evLoss: 0,
        verdict: 'info',
        headline: value ? 'Raise for value' : 'Raise that relies on folds',
        takeaway: value
          ? 'A reasonable value raise.'
          : `Raising ${bbs(extra)} more only profits if opponents fold often (a pure bluff needs about ${pct(foldNeeded)} folds).`,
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
    const verdict: Verdict =
      lossBB < 0.15 || margin < 0.02 ? 'good' : lossBB < 0.8 || margin < 0.05 ? 'close' : 'mistake';
    const word = action.type === 'fold' ? 'Fold' : 'Call';
    const headline =
      verdict === 'good'
        ? `${word} was correct`
        : verdict === 'close'
          ? `Close decision: ${action.type === 'fold' ? 'a call' : 'a fold'} was about as good`
          : action.type === 'fold'
            ? `Folding cost about ${bbs(best)}`
            : `Calling lost about ${bbs(-evCall)}`;
    const takeaway =
      action.type === 'fold'
        ? evCall > 0
          ? `Calling would have made about ${signed(evCallBB)}.`
          : `Folding avoids a call worth ${signed(evCallBB)}.`
        : evCall >= 0
          ? `Calling made about ${signed(evCallBB)}.`
          : `Calling was worth about ${signed(evCallBB)}.`;
    return {
      ...base,
      requiredEquity: required,
      evCall: evCallBB,
      evLoss: verdict === 'good' ? 0 : lossBB,
      verdict,
      headline,
      takeaway,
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
      ...base,
      requiredEquity: null,
      evCall: null,
      evLoss: 0,
      verdict: 'info',
      headline: strong ? 'Checked a strong hand' : weak ? 'Check with a weak hand' : 'Check',
      takeaway: strong
        ? 'Betting for value usually wins more here, unless you are slow-playing on purpose.'
        : weak
          ? 'Taking the free card is fine.'
          : 'A reasonable spot to keep the pot small.',
      stats: [{ label: 'Your equity', value: pct(cappedEq), tone: strong ? 'good' : weak ? 'bad' : undefined }],
      notes: ['Opponent ranges are estimated from the betting, not known.'],
    };
  }
  const foldNeeded = action.amount / (c.pot + action.amount);
  return {
    ...base,
    requiredEquity: null,
    evCall: null,
    evLoss: 0,
    verdict: 'info',
    headline: cappedEq >= 0.6 ? 'Value bet' : cappedEq <= 0.3 ? 'Bluff' : 'Semi-bluff or thin value',
    takeaway:
      cappedEq >= 0.6
        ? 'You are ahead of the range that calls.'
        : cappedEq <= 0.3
          ? `Needs about ${pct(foldNeeded)} folds to break even.`
          : 'Wins by folds now and has some equity when called.',
    stats: [
      { label: 'Bet', value: `${action.amount} into ${c.pot}` },
      { label: 'Break-even folds', value: pct(foldNeeded) },
      { label: 'Equity if called', value: pct(cappedEq), tone: cappedEq >= 0.5 ? 'good' : undefined },
    ],
    notes: [
      'Break-even folds assumes you have no equity when called.',
      'Opponent ranges are estimated from the betting, not known.',
    ],
  };
}
