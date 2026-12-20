import { describe, expect, it } from 'vitest';
import { CLASSES, N, solvePushFold } from '../src';
import { solveTree } from '../src/cfr';
import { loadTables } from '../src/tables';
import { openRaiseTree, pushFoldTree } from '../src/trees';

const tables = loadTables();
const at = (s: ReturnType<typeof solveTree>, id: string) => s.strategies.find((x) => x.id === id)!;
const classIndex = (n: string) => CLASSES.indexOf(n);

describe('the general solver on the push-or-fold game', () => {
  const stack = 10;
  const dedicated = solvePushFold(stack, tables, 1500);
  const general = solveTree(pushFoldTree(stack), tables, { iterations: 1500 });

  it('reaches an equilibrium', () => {
    expect(general.exploitability).toBeLessThan(0.01);
  });

  it('plays the same ranges as the dedicated solver', () => {
    const push = at(general, 'sb').freq[1]!;
    const call = at(general, 'bb-vs-jam').freq[1]!;
    for (let h = 0; h < N; h++) {
      // Hands right on the edge of a range can differ a little; the rest must agree.
      expect(Math.abs(push[h]! - dedicated.push[h]!)).toBeLessThan(0.15);
      expect(Math.abs(call[h]! - dedicated.call[h]!)).toBeLessThan(0.15);
    }
  });

  it('values each action as the dedicated solver does', () => {
    const ev = at(general, 'sb').ev[1]!;
    for (const hand of ['AA', 'K9o', '72o', 'A5s']) {
      const h = classIndex(hand);
      expect(ev[h]).toBeCloseTo(dedicated.evPush[h]!, 1);
    }
    // Folding as the small blind always loses the half blind.
    expect(at(general, 'sb').ev[0]![classIndex('AA')]).toBeCloseTo(-0.5, 5);
  });
});

describe('heads-up preflop with a raise', () => {
  const solved = solveTree(openRaiseTree(20), tables, { iterations: 600 });

  it('reaches an equilibrium of that game', () => {
    expect(solved.exploitability).toBeLessThan(0.05);
  });

  it('has the four decisions', () => {
    expect(solved.strategies.map((s) => s.id).sort()).toEqual(['bb-vs-jam', 'bb-vs-raise', 'sb', 'sb-vs-3bet']);
  });

  it('gives every hand a strategy that adds up to one', () => {
    for (const s of solved.strategies)
      for (let h = 0; h < N; h++) {
        const sum = s.freq.reduce((acc, f) => acc + f[h]!, 0);
        expect(sum).toBeCloseTo(1, 6);
      }
  });

  it('never folds aces and always folds the worst hand from the small blind at 20 big blinds', () => {
    const sb = at(solved, 'sb');
    expect(sb.freq[0]![classIndex('AA')]).toBeLessThan(0.01);
    expect(sb.freq[0]![classIndex('72o')]).toBeGreaterThan(0.5);
  });

  it('has the big blind fold less against a raise than against a jam', () => {
    const avgFold = (id: string) => at(solved, id).freq[0]!.reduce((a, f) => a + f, 0) / N;
    expect(avgFold('bb-vs-raise')).toBeLessThan(avgFold('bb-vs-jam'));
  });

  it('only shows hands the player can really have at a node', () => {
    const sb3 = at(solved, 'sb-vs-3bet');
    // AA raises with some chance, so it can be at that node; 72o folds before, so it almost never is.
    expect(sb3.reach[classIndex('AA')]).toBeGreaterThan(sb3.reach[classIndex('72o')]!);
    for (const r of sb3.reach) {
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
    }
  });

  it('values an action as what it earns, so the best action matches the strategy', () => {
    const sb = at(solved, 'sb');
    const h = classIndex('AA');
    const evs = sb.ev.map((e) => e[h]!);
    const best = evs.indexOf(Math.max(...evs));
    expect(sb.freq[best]![h]).toBeGreaterThan(0.3);
    expect(evs[0]).toBeCloseTo(-0.5, 5);
  });
});

describe('what the raise lines depend on', () => {
  // After a call that is not all-in the model has no postflop play, so how much the player who acts last gains there is
  // an assumption. The charts move a lot with it, which is why they are not published as solver output.
  it('moves a lot with the assumed edge of the player who acts last after the flop', () => {
    const raiseShare = (edge: number) => {
      const s = at(solveTree(openRaiseTree(15), tables, { iterations: 400, positionEdge: edge }), 'sb');
      return s.freq[1]!.reduce((a, f) => a + f, 0) / N;
    };
    expect(raiseShare(0.1)).toBeGreaterThan(raiseShare(0) + 0.15);
  }, 60_000);
});
