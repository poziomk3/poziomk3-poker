import { type Card, idToCard } from '@poker/engine';
import { classOfIds } from '@poker/review';
import type { StoredChart } from '@poker/solver';

export type Role = 'sb' | 'bb';
/** The first action is "act": push as the small blind, call as the big blind. */
export type Choice = 'act' | 'fold';

export interface Spot {
  role: Role;
  /** Both stacks, in big blinds. */
  stack: number;
  cards: [Card, Card];
  /** The starting-hand class of the cards, such as `K9o`. */
  hand: string;
}

/** Ranges of stack depth to practise, as [shortest, deepest] in big blinds. */
export const BANDS = {
  short: [1, 8],
  medium: [8, 14],
  deep: [14, 20],
  all: [1, 20],
} as const;
export type Band = keyof typeof BANDS;

/** A hand, a stack and a seat, picked at random. `stacks` are the depths that have a chart. */
export function dealSpot(
  rng: () => number,
  roles: readonly Role[],
  band: readonly [number, number],
  stacks: readonly number[],
): Spot {
  const inBand = stacks.filter((s) => s >= band[0] && s <= band[1]);
  // A band outside every chart falls back to the chart nearest to it.
  const pool =
    inBand.length > 0 ? inBand : [stacks.reduce((a, b) => (Math.abs(b - band[0]) < Math.abs(a - band[0]) ? b : a))];
  const a = Math.floor(rng() * 52);
  let b = Math.floor(rng() * 51);
  if (b >= a) b++;
  return {
    role: roles[Math.floor(rng() * roles.length)]!,
    stack: pool[Math.floor(rng() * pool.length)]!,
    cards: [idToCard(a), idToCard(b)],
    hand: classOfIds(a, b),
  };
}

/** A difference of this many big blinds or less is not counted as a mistake (a mixed hand is worth the same either way). */
const TOLERANCE = 0.02;

export interface Grade {
  correct: boolean;
  /** What the choice cost compared with the best one, in big blinds. 0 for the best choice. */
  loss: number;
  best: Choice;
  /** How often the solver takes the first action ("act") with this hand. */
  frequency: number;
  /** What acting and folding earn on average, in big blinds. */
  evAct: number;
  evFold: number;
}

/** How a choice compares with the solver's: what each action earns, and what picking the worse one costs. */
export function grade(spot: Spot, choice: Choice, chart: StoredChart, index: number): Grade {
  const sb = spot.role === 'sb';
  const frequency = (sb ? chart.push : chart.call)[index] ?? 0;
  const evAct = (sb ? chart.evPush : chart.evCall)[index] ?? 0;
  // Folding as the small blind gives up the half blind; as the big blind, facing a push, the whole blind.
  const evFold = sb ? -0.5 : -1;
  const best: Choice = evAct > evFold ? 'act' : 'fold';
  const loss = Math.max(0, Math.max(evAct, evFold) - (choice === 'act' ? evAct : evFold));
  return { correct: loss < TOLERANCE, loss, best, frequency, evAct, evFold };
}

export interface Stats {
  hands: number;
  correct: number;
  /** Big blinds given up by mistakes, in total. */
  lost: number;
  /** Right answers in a row. */
  streak: number;
  best: number;
}

export const emptyStats = (): Stats => ({ hands: 0, correct: 0, lost: 0, streak: 0, best: 0 });

export function addResult(stats: Stats, g: Grade): Stats {
  const streak = g.correct ? stats.streak + 1 : 0;
  return {
    hands: stats.hands + 1,
    correct: stats.correct + (g.correct ? 1 : 0),
    lost: stats.lost + g.loss,
    streak,
    best: Math.max(stats.best, streak),
  };
}
