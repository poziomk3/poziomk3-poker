import { type Card, cardId, categoryOf } from '@poker/engine';
import { classOfIds } from './hands';
import { equity, mulberry32 } from './equity';
import { type Combo, handPercentile } from './ranges';
import { type SeatInfo, evaluate } from './decision';
import type {
  DecisionReview,
  HandReview,
  ReviewInput,
  ReviewOptions,
  ReviewStreet,
  ShowdownReview,
  Verdict,
} from './types';

export * from './types';

const HAND_NAMES = [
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
const STREET_BY_BOARD: Record<number, ReviewStreet> = { 0: 'preflop', 3: 'flop', 4: 'turn', 5: 'river' };

export function reviewHand(input: ReviewInput, opts: ReviewOptions = {}): HandReview {
  const rng = mulberry32(opts.seed ?? 1);
  const samples = opts.samples ?? 2500;
  const { events, heroSeat: hero, names } = input;
  const start = events.find((e) => e.type === 'hand-start');
  const holeEv = events.find((e) => e.type === 'deal-hole' && e.seat === hero);
  if (!start || start.type !== 'hand-start' || !holeEv || holeEv.type !== 'deal-hole')
    throw new Error('incomplete hand data');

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
            street,
            board,
            hole,
            holeIds,
            bb,
            pot,
            bet,
            currentBet,
            stack,
            folded,
            info,
            raises,
            limps,
            start,
            hero,
            names,
            action: { type: e.action, amount: e.amount, to: e.to, allIn: e.allIn },
            rng,
            samples,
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
      equityByStreet.push({
        street: STREET_BY_BOARD[len]!,
        equity: equity(holeIds, boardIds.slice(0, len), oppRanges, Math.min(samples, 1500), rng),
      });
    }
    showdown = {
      opponents: theirs.map((s) => {
        const a = cardId(s.cards[0]);
        const b = cardId(s.cards[1]);
        return {
          name: names[s.seat] ?? 'Opponent',
          cards: s.cards,
          handName: HAND_NAMES[categoryOf(s.score)]!,
          startingHand: classOfIds(a, b),
          topPercent: Math.round(handPercentile(a, b)),
        };
      }),
      equityByStreet,
    };
  }
  return { hole, decisions, showdown, summary };
}
