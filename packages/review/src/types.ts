import type { Card, HandEvent } from '@poker/engine';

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
