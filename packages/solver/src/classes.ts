import { allClasses, combosOfClass } from '@poker/review';

/** The 169 starting-hand classes, in one fixed order that the data files and the solver share. */
export const CLASSES: readonly string[] = allClasses();
export const N = CLASSES.length;

/** `CLASSES[i]`'s concrete hands, as [card, card] pairs of card ids. */
const COMBOS: readonly (readonly [number, number][])[] = CLASSES.map((c) => combosOfClass(c));

export const combosOf = (cls: number): readonly [number, number][] => COMBOS[cls]!;

const clash = (x: readonly [number, number], y: readonly [number, number]) =>
  x[0] === y[0] || x[0] === y[1] || x[1] === y[0] || x[1] === y[1];

/** Every way to deal one hand of class `a` and one of class `b` that share no card. */
export function dealPairs(a: number, b: number): [[number, number], [number, number]][] {
  const out: [[number, number], [number, number]][] = [];
  for (const x of combosOf(a)) for (const y of combosOf(b)) if (!clash(x, y)) out.push([x, y]);
  return out;
}

/**
 * `weights[a * N + b]` is how many ways class `a` and class `b` can be dealt together without sharing a card. Divide by
 * the sum of all of them to get the chance of that deal.
 */
export function dealWeights(): Float64Array {
  const w = new Float64Array(N * N);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) w[a * N + b] = dealPairs(a, b).length;
  return w;
}
