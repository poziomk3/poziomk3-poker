import { N } from './classes';
import type { Tables } from './pushFold';

/** Player 0 is the small blind, player 1 the big blind. Every hand is one of the 169 starting-hand classes. */
export type Player = 0 | 1;

/** A player chooses one of the actions; `children[k]` is what follows `actions[k]`. */
export interface ActionNode {
  kind: 'action';
  /** Names the node in the solution. */
  id: string;
  player: Player;
  actions: string[];
  children: Node[];
}

/** One player gives up. `invested` is what each has put in the pot by now, in big blinds. */
export interface FoldNode {
  kind: 'fold';
  folder: Player;
  invested: [number, number];
}

/** Nobody folds and the hands are compared on equity. `allIn` ends the betting; otherwise play would go on after the flop. */
export interface ShowdownNode {
  kind: 'showdown';
  invested: [number, number];
  allIn: boolean;
}

export type Node = ActionNode | FoldNode | ShowdownNode;

export interface NodeStrategy {
  id: string;
  player: Player;
  actions: string[];
  /** `freq[k][h]`: how often the player takes action k with hand h (0-1). Hands that never get here are spread evenly. */
  freq: number[][];
  /** `ev[k][h]`: what action k earns hand h on average, in big blinds, over the hands the other player brings here. */
  ev: number[][];
  /** `reach[h]`: how likely the player is to get here with hand h, from their own earlier choices (0-1). */
  reach: number[];
}

export interface Solution {
  strategies: NodeStrategy[];
  /** What both players together could gain by best-replying. Near 0 means an equilibrium. */
  exploitability: number;
}

export interface Options {
  iterations?: number;
  /** A share of the pot given to the small blind, who acts last after the flop, when play goes on past the flop. */
  positionEdge?: number;
}

type Vec = Float64Array;
type Pair = [Vec, Vec];

/** Regrets and the running strategy for one decision node. */
interface Learner {
  regret: Vec;
  sum: Vec;
}

const ones = (): Vec => new Float64Array(N).fill(1);

class Solver {
  /** `w[a * N + b]`: the chance of dealing class a to the small blind and b to the big blind. */
  private readonly w: Vec;
  private readonly eq: ArrayLike<number>;
  private readonly edge: number;
  private readonly cache = new Map<Node, Vec>();
  private readonly learners = new Map<ActionNode, Learner>();

  constructor(t: Tables, edge: number) {
    let total = 0;
    for (let i = 0; i < N * N; i++) total += t.weights[i]!;
    this.w = Float64Array.from({ length: N * N }, (_, i) => t.weights[i]! / total);
    this.eq = t.equity;
    this.edge = edge;
  }

  /** The small blind's result at a terminal, with each deal weighted by its chance: `m[a * N + b]`. */
  private terminal(node: FoldNode | ShowdownNode): Vec {
    let m = this.cache.get(node);
    if (m) return m;
    m = new Float64Array(N * N);
    const [i0, i1] = node.invested;
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        const k = a * N + b;
        let u: number;
        if (node.kind === 'fold') u = node.folder === 0 ? -i0 : i1;
        else {
          const pot = i0 + i1;
          u = this.eq[k]! * pot - i0 + (node.allIn ? 0 : this.edge * pot);
        }
        m[k] = this.w[k]! * u;
      }
    this.cache.set(node, m);
    return m;
  }

  /** Weight of the other player's hands that are still in play, for each of this player's hands. */
  private mass(player: Player, opp: Vec): Vec {
    const out = new Float64Array(N);
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        if (player === 0) out[a]! += this.w[a * N + b]! * opp[b]!;
        else out[b]! += this.w[a * N + b]! * opp[a]!;
      }
    return out;
  }

  /** Each player's counterfactual value of every hand at a terminal, given the other player's reach. */
  private payoff(node: FoldNode | ShowdownNode, r0: Vec, r1: Vec): Pair {
    const m = this.terminal(node);
    const v0 = new Float64Array(N);
    const v1 = new Float64Array(N);
    for (let a = 0; a < N; a++)
      for (let b = 0; b < N; b++) {
        const x = m[a * N + b]!;
        v0[a]! += x * r1[b]!;
        v1[b]! -= x * r0[a]!;
      }
    return [v0, v1];
  }

  private learner(node: ActionNode): Learner {
    let l = this.learners.get(node);
    if (!l) {
      const size = node.actions.length * N;
      l = { regret: new Float64Array(size), sum: new Float64Array(size) };
      this.learners.set(node, l);
    }
    return l;
  }

  /** The strategy that regret matching gives now: each action in proportion to its regret, evenly if there is none. */
  private current(node: ActionNode): Vec {
    const { regret } = this.learner(node);
    const k = node.actions.length;
    const s = new Float64Array(k * N);
    for (let h = 0; h < N; h++) {
      let total = 0;
      for (let i = 0; i < k; i++) total += regret[i * N + h]!;
      for (let i = 0; i < k; i++) s[i * N + h] = total > 0 ? regret[i * N + h]! / total : 1 / k;
    }
    return s;
  }

  /** The average strategy over all rounds so far, which is the one that converges. */
  private average(node: ActionNode): Vec {
    const { sum } = this.learner(node);
    const k = node.actions.length;
    const s = new Float64Array(k * N);
    for (let h = 0; h < N; h++) {
      let total = 0;
      for (let i = 0; i < k; i++) total += sum[i * N + h]!;
      for (let i = 0; i < k; i++) s[i * N + h] = total > 0 ? sum[i * N + h]! / total : 1 / k;
    }
    return s;
  }

  /**
   * One walk down the tree. `r0` and `r1` are how likely each player is to reach this node with each hand. Returns the
   * counterfactual value of every hand for both players. When `learn` is set, regrets and the running strategy update
   * on the way back up; `seen` is told about every decision node with the value of each action.
   */
  private walk(
    node: Node,
    r0: Vec,
    r1: Vec,
    strategy: (n: ActionNode) => Vec,
    learn: number,
    seen?: (n: ActionNode, own: Vec[], reach: Vec, opp: Vec) => void,
  ): Pair {
    if (node.kind !== 'action') return this.payoff(node, r0, r1);
    const p = node.player;
    const own = p === 0 ? r0 : r1;
    const sigma = strategy(node);
    const k = node.actions.length;
    const mine: Vec[] = [];
    const theirs = new Float64Array(N);
    const value = new Float64Array(N);
    for (let i = 0; i < k; i++) {
      const next = new Float64Array(N);
      for (let h = 0; h < N; h++) next[h] = own[h]! * sigma[i * N + h]!;
      const [c0, c1] = this.walk(node.children[i]!, p === 0 ? next : r0, p === 1 ? next : r1, strategy, learn, seen);
      const cp = p === 0 ? c0 : c1;
      const co = p === 0 ? c1 : c0;
      mine.push(cp);
      for (let h = 0; h < N; h++) {
        theirs[h]! += co[h]!;
        value[h]! += sigma[i * N + h]! * cp[h]!;
      }
    }
    if (learn > 0) {
      const l = this.learner(node);
      for (let i = 0; i < k; i++)
        for (let h = 0; h < N; h++) {
          const j = i * N + h;
          // Regrets never go below zero (the "+" in CFR+), and later rounds count for more.
          l.regret[j] = Math.max(0, l.regret[j]! + mine[i]![h]! - value[h]!);
          l.sum[j]! += learn * own[h]! * sigma[j]!;
        }
    }
    seen?.(node, mine, own, p === 0 ? r1 : r0);
    return p === 0 ? [value, theirs] : [theirs, value];
  }

  /** The most that `player` can win against the other's average strategy, by choosing the best action with every hand. */
  private bestReply(node: Node, player: Player, opp: Vec): Vec {
    if (node.kind !== 'action') {
      // Only the other player's reach matters for this player's values.
      const [v0, v1] = this.payoff(node, player === 1 ? opp : ones(), player === 0 ? opp : ones());
      return player === 0 ? v0 : v1;
    }
    const k = node.actions.length;
    if (node.player === player) {
      const best = new Float64Array(N).fill(-Infinity);
      for (let i = 0; i < k; i++) {
        const v = this.bestReply(node.children[i]!, player, opp);
        for (let h = 0; h < N; h++) best[h] = Math.max(best[h]!, v[h]!);
      }
      return best;
    }
    const sigma = this.average(node);
    const total = new Float64Array(N);
    for (let i = 0; i < k; i++) {
      const next = new Float64Array(N);
      for (let h = 0; h < N; h++) next[h] = opp[h]! * sigma[i * N + h]!;
      const v = this.bestReply(node.children[i]!, player, next);
      for (let h = 0; h < N; h++) total[h]! += v[h]!;
    }
    return total;
  }

  solve(root: Node, iterations: number): Solution {
    for (let it = 1; it <= iterations; it++) this.walk(root, ones(), ones(), (n) => this.current(n), it);

    const strategies: NodeStrategy[] = [];
    // A pass with the final strategy records what each action is worth to each hand, and who gets there.
    this.walk(
      root,
      ones(),
      ones(),
      (n) => this.average(n),
      0,
      (node, own, reach, opp) => {
        const mass = this.mass(node.player, opp);
        const sigma = this.average(node);
        const k = node.actions.length;
        strategies.push({
          id: node.id,
          player: node.player,
          actions: node.actions,
          freq: Array.from({ length: k }, (_, i) => Array.from({ length: N }, (_, h) => sigma[i * N + h]!)),
          ev: own.map((v) => Array.from(v, (x, h) => (mass[h]! > 1e-12 ? x / mass[h]! : 0))),
          reach: Array.from(reach),
        });
      },
    );

    let exploitability = 0;
    for (const player of [0, 1] as const) for (const x of this.bestReply(root, player, ones())) exploitability += x;
    return { strategies, exploitability };
  }
}

/** Solves a game tree with CFR+: both players replay it, shifting towards the actions they regret not taking. */
export function solveTree(root: Node, t: Tables, options: Options = {}): Solution {
  return new Solver(t, options.positionEdge ?? 0).solve(root, options.iterations ?? 1000);
}
