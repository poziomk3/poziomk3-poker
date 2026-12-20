import { N } from './classes';

/**
 * Heads-up push or fold, no ante. The small blind (SB) posts 0.5 and either folds or pushes all-in; the big blind (BB)
 * posts 1 and, facing a push, either calls or folds. Both stacks are `stack` big blinds, and chips are all that count.
 *
 * Every number is in big blinds, from the point of view of the player named.
 */
export interface PushFoldChart {
  /** Effective stack in big blinds. */
  stack: number;
  /** For each of the 169 classes, how often the SB pushes (0-1). */
  push: number[];
  /** For each class, how often the BB calls a push (0-1). */
  call: number[];
  /** The SB's average result with each class when pushing. Folding is always -0.5. */
  evPush: number[];
  /** The BB's average result with each class when calling a push (against the pushing range). Folding is -1. */
  evCall: number[];
  /** How much a player could gain by playing the best reply to the other's chart. Near 0 means it is a Nash equilibrium. */
  exploitability: number;
}

export interface Tables {
  /** `equity[a * N + b]`: class a's equity against class b, all-in. */
  equity: ArrayLike<number>;
  /** `weights[a * N + b]`: ways to deal a and b together. */
  weights: ArrayLike<number>;
}

const SB_BLIND = 0.5;
const BB_BLIND = 1;

/** Everything about the deal that the two players' choices are worked out from. */
interface Game {
  stack: number;
  eq: ArrayLike<number>;
  w: ArrayLike<number>;
  /** Total weight of all deals. */
  total: number;
  /** Weight of each SB class over all BB hands, and of each BB class over all SB hands. */
  rowSum: Float64Array;
  colSum: Float64Array;
}

function game(stack: number, t: Tables): Game {
  const rowSum = new Float64Array(N);
  const colSum = new Float64Array(N);
  let total = 0;
  for (let a = 0; a < N; a++)
    for (let b = 0; b < N; b++) {
      const x = t.weights[a * N + b]!;
      rowSum[a]! += x;
      colSum[b]! += x;
      total += x;
    }
  return { stack, eq: t.equity, w: t.weights, total, rowSum, colSum };
}

/**
 * What each SB class earns by pushing, and what each BB class earns by calling, against the other's strategy. Both are
 * "counterfactual": weighted by how likely the deal and the other player's push make that spot, so they add up across
 * classes to the player's whole result.
 */
function actionValues(g: Game, push: ArrayLike<number>, call: ArrayLike<number>) {
  const uPush = new Float64Array(N);
  const uCall = new Float64Array(N);
  const reachCall = new Float64Array(N);
  for (let a = 0; a < N; a++) {
    for (let b = 0; b < N; b++) {
      const w = g.w[a * N + b]! / g.total;
      const e = g.eq[a * N + b]!;
      const showdown = g.stack * (2 * e - 1);
      // SB with class a pushes into BB class b, who calls or folds.
      uPush[a]! += w * ((1 - call[b]!) * BB_BLIND + call[b]! * showdown);
      // BB with class b calls SB class a's push (which happens with probability push[a]).
      const pushed = w * push[a]!;
      uCall[b]! += pushed * -showdown;
      reachCall[b]! += pushed;
    }
  }
  return { uPush, uCall, reachCall };
}

/** How far a pair of strategies is from an equilibrium: what both players together could gain by best-replying. */
export function exploitability(stack: number, t: Tables, push: ArrayLike<number>, call: ArrayLike<number>): number {
  const g = game(stack, t);
  const { uPush, uCall, reachCall } = actionValues(g, push, call);
  let sbBest = 0;
  let bbBest = 0;
  for (let a = 0; a < N; a++) {
    const fold = (-SB_BLIND * g.rowSum[a]!) / g.total;
    sbBest += Math.max(uPush[a]!, fold);
    // The BB also wins the SB's blind whenever the SB folds, whatever it holds.
    bbBest += (SB_BLIND * g.rowSum[a]! * (1 - push[a]!)) / g.total;
  }
  for (let b = 0; b < N; b++) bbBest += Math.max(uCall[b]!, -BB_BLIND * reachCall[b]!);
  return sbBest + bbBest;
}

/**
 * One step of regret matching for a choice between two actions. `regretA` and `regretF` are what the player has so
 * far lost by not always taking action A (push or call) or F (fold). The next chance of A is its share of the regret.
 * Regrets never go below zero (the "+" in CFR+), so an old mistake is forgotten as soon as it stops being one.
 */
function regretMatch(
  regret: { a: Float64Array; f: Float64Array },
  i: number,
  p: number,
  uA: number,
  uF: number,
): number {
  const value = p * uA + (1 - p) * uF;
  regret.a[i] = Math.max(0, regret.a[i]! + uA - value);
  regret.f[i] = Math.max(0, regret.f[i]! + uF - value);
  const sum = regret.a[i]! + regret.f[i]!;
  return sum > 0 ? regret.a[i]! / sum : 0.5;
}

/**
 * Finds the equilibrium of the push-or-fold game for one stack with counterfactual regret minimisation (CFR+): both
 * players keep replaying the game, shifting towards the actions they regret not having taken, and the average of their
 * strategies settles on the equilibrium.
 */
export function solvePushFold(stack: number, t: Tables, iterations = 2000): PushFoldChart {
  const g = game(stack, t);
  const sbRegret = { a: new Float64Array(N), f: new Float64Array(N) };
  const bbRegret = { a: new Float64Array(N), f: new Float64Array(N) };
  const sbSum = new Float64Array(N);
  const bbSum = new Float64Array(N);
  let push = new Float64Array(N).fill(0.5);
  let call = new Float64Array(N).fill(0.5);

  for (let it = 1; it <= iterations; it++) {
    const { uPush, uCall, reachCall } = actionValues(g, push, call);
    // Later iterations count for more (linear averaging), which settles faster than a plain average.
    for (let i = 0; i < N; i++) {
      sbSum[i]! += it * push[i]!;
      bbSum[i]! += it * call[i]!;
    }
    const nextPush = new Float64Array(N);
    const nextCall = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      nextPush[i] = regretMatch(sbRegret, i, push[i]!, uPush[i]!, (-SB_BLIND * g.rowSum[i]!) / g.total);
      nextCall[i] = regretMatch(bbRegret, i, call[i]!, uCall[i]!, -BB_BLIND * reachCall[i]!);
    }
    push = nextPush;
    call = nextCall;
  }
  const weight = (iterations * (iterations + 1)) / 2;
  return finish(g, t, stack, sbSum, bbSum, weight);
}

function finish(
  g: Game,
  t: Tables,
  stack: number,
  sbSum: Float64Array,
  bbSum: Float64Array,
  weight: number,
): PushFoldChart {
  const push = Array.from(sbSum, (x) => x / weight);
  const call = Array.from(bbSum, (x) => x / weight);
  const { uPush, uCall, reachCall } = actionValues(g, push, call);
  return {
    stack,
    push,
    call,
    evPush: Array.from(uPush, (u, a) => (g.rowSum[a]! > 0 ? (u * g.total) / g.rowSum[a]! : 0)),
    evCall: Array.from(uCall, (u, b) => (reachCall[b]! > 1e-12 ? u / reachCall[b]! : 0)),
    exploitability: exploitability(stack, t, push, call),
  };
}
