import { describe, expect, it } from 'vitest';
import { CLASSES, N, PUSH_FOLD, STACKS, chartAt, classIndex, exploitability } from '../src';
import { loadTables } from '../src/tables';

describe('the stored charts', () => {
  it('cover every half big blind from 1 to 20', () => {
    expect(STACKS[0]).toBe(1);
    expect(STACKS.at(-1)).toBe(20);
    expect(STACKS).toHaveLength(39);
    for (let i = 1; i < STACKS.length; i++) expect(STACKS[i]! - STACKS[i - 1]!).toBe(0.5);
  });

  it('list the hands in the same order as the solver', () => {
    expect(PUSH_FOLD.classes).toEqual([...CLASSES]);
    expect(classIndex('AA')).toBe(CLASSES.indexOf('AA'));
    expect(classIndex('nonsense')).toBe(-1);
  });

  it('have one number per hand, each chance between 0 and 1', () => {
    for (const c of PUSH_FOLD.charts) {
      for (const list of [c.push, c.call, c.evPush, c.evCall]) expect(list).toHaveLength(N);
      for (const x of [...c.push, ...c.call]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(1);
      }
    }
  });

  it('are still an equilibrium after rounding, at every stack', () => {
    const tables = loadTables();
    for (const c of PUSH_FOLD.charts) expect(exploitability(c.stack, tables, c.push, c.call)).toBeLessThan(0.01);
  });
});

describe('chartAt', () => {
  it('finds the chart of that stack, or the nearest one', () => {
    expect(chartAt(10).stack).toBe(10);
    expect(chartAt(10.2).stack).toBe(10);
    expect(chartAt(10.3).stack).toBe(10.5);
  });
  it('gives the end chart for a stack outside the range', () => {
    expect(chartAt(0).stack).toBe(1);
    expect(chartAt(100).stack).toBe(20);
  });
});
