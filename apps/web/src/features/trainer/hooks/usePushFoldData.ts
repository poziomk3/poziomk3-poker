import { useEffect, useState } from 'react';

type Solver = typeof import('@poker/solver');

let loaded: Solver | null = null;
let loading: Promise<Solver> | null = null;

/** The charts are a few hundred kilobytes, so they are fetched when a page that needs them opens, not with the app. */
const load = (): Promise<Solver> => (loading ??= import('@poker/solver').then((m) => (loaded = m)));

/** The push-or-fold charts, or null until they have arrived. */
export function usePushFoldData(): Solver | null {
  const [data, setData] = useState<Solver | null>(loaded);
  useEffect(() => {
    if (data) return;
    let alive = true;
    void load().then((m) => alive && setData(m));
    return () => {
      alive = false;
    };
  }, [data]);
  return data;
}
