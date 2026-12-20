import { useEffect, useState } from 'react';
import { type Combo, type RangeEquityResult, addRangeEquity, emptyRun, mulberry32, summarize } from '@poker/review';

export type EquityState =
  { status: 'idle' } | { status: 'running' | 'done'; result: RangeEquityResult } | { status: 'impossible' };

const BATCH = 2500;

/**
 * Works out the hero's equity against the opponent in small pieces, so the page stays responsive, and updates the
 * answer after each piece. It starts over whenever a hand, range or board changes. `ready` is false while the inputs
 * are not complete, which leaves the state idle.
 */
export function useEquity(
  hero: readonly Combo[],
  villain: readonly Combo[],
  board: readonly number[],
  ready: boolean,
  deals: number,
): EquityState {
  const [state, setState] = useState<EquityState>({ status: 'idle' });

  useEffect(() => {
    if (!ready) {
      setState({ status: 'idle' });
      return;
    }
    const run = emptyRun();
    const rng = mulberry32(1);
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      if (!addRangeEquity(run, hero, villain, board, BATCH, rng)) {
        setState({ status: 'impossible' });
        return;
      }
      const result = summarize(run)!;
      const done = run.samples >= deals;
      setState({ status: done ? 'done' : 'running', result });
      if (!done) timer = setTimeout(step, 0);
    };
    timer = setTimeout(step, 0);
    return () => clearTimeout(timer);
  }, [hero, villain, board, ready, deals]);

  return state;
}
