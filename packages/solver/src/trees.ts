import type { Node } from './cfr';

const SB = 0.5;
const BB = 1;

/** The push-or-fold game as a tree, for checking the general solver against the dedicated one. */
export function pushFoldTree(stack: number): Node {
  return {
    kind: 'action',
    id: 'sb',
    player: 0,
    actions: ['fold', 'jam'],
    children: [
      { kind: 'fold', folder: 0, invested: [SB, BB] },
      {
        kind: 'action',
        id: 'bb-vs-jam',
        player: 1,
        actions: ['fold', 'call'],
        children: [
          { kind: 'fold', folder: 1, invested: [stack, BB] },
          { kind: 'showdown', invested: [stack, stack], allIn: true },
        ],
      },
    ],
  };
}

/**
 * Heads-up preflop with a raise before the all-in, no ante. The small blind folds, raises to `open` big blinds or
 * jams. Facing a raise the big blind folds, calls (and the hand goes to the flop) or jams over it, and then the small
 * blind folds or calls. There is no limping and no 3-bet smaller than all-in.
 *
 * Caution: a call that is not all-in goes to a showdown on raw equity, with no betting after the flop. The answer is
 * very sensitive to that (see `positionEdge` in `solveTree`), so this is a model to learn from, not a GTO chart.
 */
export function openRaiseTree(stack: number, open = 2): Node {
  const jamOver: Node = {
    kind: 'action',
    id: 'sb-vs-3bet',
    player: 0,
    actions: ['fold', 'call'],
    children: [
      { kind: 'fold', folder: 0, invested: [open, stack] },
      { kind: 'showdown', invested: [stack, stack], allIn: true },
    ],
  };
  const vsRaise: Node = {
    kind: 'action',
    id: 'bb-vs-raise',
    player: 1,
    actions: ['fold', 'call', 'jam'],
    children: [
      { kind: 'fold', folder: 1, invested: [open, BB] },
      { kind: 'showdown', invested: [open, open], allIn: false },
      jamOver,
    ],
  };
  const vsJam: Node = {
    kind: 'action',
    id: 'bb-vs-jam',
    player: 1,
    actions: ['fold', 'call'],
    children: [
      { kind: 'fold', folder: 1, invested: [stack, BB] },
      { kind: 'showdown', invested: [stack, stack], allIn: true },
    ],
  };
  return {
    kind: 'action',
    id: 'sb',
    player: 0,
    actions: ['fold', 'raise', 'jam'],
    children: [{ kind: 'fold', folder: 0, invested: [SB, BB] }, vsRaise, vsJam],
  };
}
