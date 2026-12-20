import { beforeAll, describe, expect, it } from 'vitest';
import { CLASSES, N, dealWeights } from '../src';
import { type PushFoldChart, exploitability, solvePushFold } from '../src/pushFold';
import { loadTables } from '../src/tables';

const at = (name: string) => CLASSES.indexOf(name);
const tables = loadTables();
const weights = dealWeights();

/** The share of all hands (not classes) that a strategy plays, counting each hand by how often it is dealt. */
function share(freq: number[]): number {
  let on = 0;
  let all = 0;
  for (let a = 0; a < N; a++) {
    let row = 0;
    for (let b = 0; b < N; b++) row += weights[a * N + b]!;
    on += freq[a]! * row;
    all += row;
  }
  return on / all;
}

const solved = new Map<number, PushFoldChart>();
// A thousand rounds is already far past what the tests need. Coverage runs the code slowly, so allow a minute.
beforeAll(() => {
  for (const stack of [1, 2, 5, 10, 15, 20]) solved.set(stack, solvePushFold(stack, tables, 1000));
}, 60_000);
const chart = (stack: number) => solved.get(stack)!;

describe('the push or fold equilibrium', () => {
  it('is an equilibrium: neither player can gain by changing their chart', () => {
    for (const stack of [2, 5, 10, 15, 20]) expect(chart(stack).exploitability).toBeLessThan(0.01);
  });

  it('is only an equilibrium when both charts are right', () => {
    // The small blind never pushes, so the big blind should be pushed against, and the SB loses a lot by folding.
    const never = new Array(N).fill(0);
    const always = new Array(N).fill(1);
    expect(exploitability(10, tables, never, always)).toBeGreaterThan(0.3);
    expect(exploitability(10, tables, always, always)).toBeGreaterThan(0.3);
  });

  it('keeps every chance between 0 and 1', () => {
    for (const c of solved.values())
      for (const x of [...c.push, ...c.call]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
      }
  });

  it('pushes and calls with the best hands and folds the worst', () => {
    const c = chart(10);
    expect(c.push[at('AA')]).toBeGreaterThan(0.99);
    expect(c.call[at('AA')]).toBeGreaterThan(0.99);
    expect(c.push[at('72o')]).toBeLessThan(0.05);
    expect(c.call[at('72o')]).toBeLessThan(0.01);
    expect(c.push[at('A5s')]).toBeGreaterThan(0.99);
  });

  it('plays fewer hands the deeper the stacks are', () => {
    const stacks = [2, 5, 10, 15, 20];
    for (let i = 1; i < stacks.length; i++) {
      expect(share(chart(stacks[i]!).push)).toBeLessThan(share(chart(stacks[i - 1]!).push));
      expect(share(chart(stacks[i]!).call)).toBeLessThan(share(chart(stacks[i - 1]!).call));
    }
  });

  it('pushes more than it calls: the small blind has the better price', () => {
    for (const stack of [5, 10, 15, 20]) expect(share(chart(stack).push)).toBeGreaterThan(share(chart(stack).call));
  });

  it('plays every hand when the stack is a single big blind', () => {
    expect(share(chart(1).push)).toBeGreaterThan(0.99);
    expect(share(chart(1).call)).toBeGreaterThan(0.99);
  });

  it('shows the cost of a bad hand: a push with 72o loses more than the 0.5 of folding', () => {
    const c = chart(15);
    expect(c.evPush[at('72o')]).toBeLessThan(-0.5);
    expect(c.evPush[at('AA')]).toBeGreaterThan(1);
    // Facing a push, folding loses the whole big blind; a call with aces wins far more than that.
    expect(c.evCall[at('AA')]).toBeGreaterThan(1);
    expect(c.evCall[at('72o')]).toBeLessThan(-1);
  });

  it('pushes a hand exactly when pushing beats folding, apart from the hands on the edge', () => {
    const c = chart(10);
    for (let a = 0; a < N; a++) {
      if (c.push[a]! > 0.99) expect(c.evPush[a]!).toBeGreaterThan(-0.5 - 0.02);
      if (c.push[a]! < 0.01) expect(c.evPush[a]!).toBeLessThan(-0.5 + 0.02);
    }
  });
});
