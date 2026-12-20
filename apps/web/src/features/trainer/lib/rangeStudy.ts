import { formatRange } from '@poker/review';
import type { ActionKind } from '@/shared/lib';
import { shareOfAllHands } from './pushFold';

type Solver = typeof import('@poker/solver');

export type ScenarioId = 'hu-sb' | 'hu-bb';

export interface ActionInfo {
  /** Names the action in the messages. */
  id: 'fold' | 'push' | 'call';
  kind: ActionKind;
}

/** A spot to study, with its actions in the order the data lists them. */
export interface Scenario {
  id: ScenarioId;
  actions: ActionInfo[];
}

export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'hu-sb',
    actions: [
      { id: 'fold', kind: 'fold' },
      { id: 'push', kind: 'raise' },
    ],
  },
  {
    id: 'hu-bb',
    actions: [
      { id: 'fold', kind: 'fold' },
      { id: 'call', kind: 'call' },
    ],
  },
];

/** What the solver says about one spot at one stack: for each action and each of the 169 hands, how often and what it earns. */
export interface Spot {
  classes: readonly string[];
  /** `freq[k][h]`, 0-1. */
  freq: number[][];
  /** `ev[k][h]`, in big blinds. */
  ev: number[][];
}

/** The solved spot for a scenario at the stack nearest to `stack`. */
export function spotFor(solver: Solver, scenario: ScenarioId, stack: number): Spot {
  const chart = solver.chartAt(stack);
  const classes = solver.PUSH_FOLD.classes;
  const sb = scenario === 'hu-sb';
  const act = sb ? chart.push : chart.call;
  return {
    classes,
    freq: [act.map((f) => 1 - f), [...act]],
    // Folding is worth a fixed amount whatever the hand: the half blind, or the whole blind.
    ev: [classes.map(() => (sb ? -0.5 : -1)), [...(sb ? chart.evPush : chart.evCall)]],
  };
}

/** The share of all two-card hands that take action `k`. */
export const shareOf = (spot: Spot, k: number): number => shareOfAllHands(spot.classes, spot.freq[k]!);

/** Hands that always take action `k` (every time, to the nearest hundredth), written as short range notation. */
export function alwaysRange(spot: Spot, k: number): string {
  return formatRange(spot.classes.filter((_, h) => spot.freq[k]![h]! >= 0.99));
}

/** Hands that sometimes take action `k` and sometimes not, with how often. Strongest hand first, in the grid's order. */
export function mixedHands(spot: Spot, k: number): { hand: string; share: number }[] {
  const out: { hand: string; share: number }[] = [];
  spot.classes.forEach((hand, h) => {
    const f = spot.freq[k]![h]!;
    if (f > 0.01 && f < 0.99) out.push({ hand, share: f });
  });
  return out;
}
