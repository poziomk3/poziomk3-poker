import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoredChart } from '@poker/solver';
import {
  type Choice,
  type Grade,
  type Role,
  type Spot,
  type Stats,
  addResult,
  dealSpot,
  emptyStats,
  grade,
  BANDS,
  type Band,
} from '../lib/drill';

type Solver = typeof import('@poker/solver');

export interface Answer {
  choice: Choice;
  grade: Grade;
}

export interface Settings {
  seat: 'both' | Role;
  depth: Band;
}

interface Drill {
  spot: Spot;
  /** The solver's chart for the spot's stack. */
  chart: StoredChart;
  answer: Answer | null;
  stats: Stats;
  choose: (choice: Choice) => void;
  next: () => void;
  reset: () => void;
}

const deal = (solver: Solver, settings: Settings, rng: () => number): Spot =>
  dealSpot(rng, settings.seat === 'both' ? ['sb', 'bb'] : [settings.seat], BANDS[settings.depth], solver.STACKS);

/** One drill session: the spot on the table, the answer once given, and the running score. */
export function useDrill(solver: Solver, settings: Settings, rng: () => number = Math.random): Drill {
  const [spot, setSpot] = useState(() => deal(solver, settings, rng));
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [stats, setStats] = useState(emptyStats);
  const chart = solver.chartAt(spot.stack);

  // Changing the seat or the depth deals a fresh hand at once, so the table never shows one that does not fit.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSpot(deal(solver, settings, rng));
    setAnswer(null);
    // `rng` is left out on purpose: only the settings should cause a new deal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.seat, settings.depth]);

  const choose = useCallback(
    (choice: Choice) => {
      if (answer) return;
      const g = grade(spot, choice, chart, solver.classIndex(spot.hand));
      setAnswer({ choice, grade: g });
      setStats((s) => addResult(s, g));
    },
    [answer, spot, chart, solver],
  );

  const next = useCallback(() => {
    setSpot(deal(solver, settings, rng));
    setAnswer(null);
  }, [solver, settings, rng]);

  const reset = useCallback(() => {
    setStats(emptyStats());
    setSpot(deal(solver, settings, rng));
    setAnswer(null);
  }, [solver, settings, rng]);

  return { spot, chart, answer, stats, choose, next, reset };
}
