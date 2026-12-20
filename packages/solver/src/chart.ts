import data from './data/pushfold.json';

/** One stack's equilibrium as stored: the same numbers as a solved chart, rounded, without the exploitability. */
export interface StoredChart {
  stack: number;
  /** For each class in `classes` order, how often the small blind pushes (0-1). */
  push: number[];
  /** How often the big blind calls a push. */
  call: number[];
  /** The small blind's result in big blinds with each class when pushing (folding is -0.5). */
  evPush: number[];
  /** The big blind's result with each class when calling a push (folding is -1). */
  evCall: number[];
}

export interface PushFoldData {
  /** How many rounds of solving produced these charts. */
  iterations: number;
  /** The 169 starting hands, in the order the arrays use. */
  classes: string[];
  charts: StoredChart[];
}

/** Heads-up push-or-fold equilibrium charts for every stack from 1 to 20 big blinds in half-blind steps. */
export const PUSH_FOLD: PushFoldData = data;

/** The stack sizes that have a chart. */
export const STACKS: number[] = data.charts.map((c) => c.stack);

/** The chart whose stack is closest to `stack`; asking for less than the smallest or more than the largest gives that end. */
export function chartAt(stack: number): StoredChart {
  let best = PUSH_FOLD.charts[0]!;
  for (const c of PUSH_FOLD.charts) if (Math.abs(c.stack - stack) < Math.abs(best.stack - stack)) best = c;
  return best;
}

/** Where a starting hand such as `AKs` sits in the chart arrays, or -1 if it is not a hand. */
export const classIndex = (name: string): number => PUSH_FOLD.classes.indexOf(name);
