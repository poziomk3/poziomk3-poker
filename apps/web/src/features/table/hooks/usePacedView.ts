import { useCallback, useEffect, useRef, useState } from 'react';
import type { TableView } from '@poker/table';
import { gapBefore } from '../lib/pacing';

/** More waiting views than this means we fell behind (a background tab): skip ahead instead of replaying. */
const MAX_QUEUE = 4;

/**
 * The table as it should be shown: the latest server view, but with other players' actions spaced out so a
 * run of instant folds and calls can be followed. Sounds and animations follow what is shown, so they stay in step.
 */
export function usePacedView(view: TableView | null): TableView | null {
  const [shown, setShown] = useState<TableView | null>(view);
  const queue = useRef<TableView[]>([]);
  const current = useRef<TableView | null>(view);
  const shownAt = useRef(Date.now());
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((v: TableView | null) => {
    current.current = v;
    shownAt.current = Date.now();
    setShown(v);
  }, []);

  const pump = useCallback(() => {
    window.clearTimeout(timer.current);
    while (queue.current.length > 0) {
      const next = queue.current[0]!;
      const wait = shownAt.current + gapBefore(current.current, next) - Date.now();
      if (wait > 0) {
        timer.current = window.setTimeout(pump, wait);
        return;
      }
      queue.current.shift();
      show(next);
    }
  }, [show]);

  useEffect(() => {
    if (view === current.current) return;
    if (!view || (current.current && view.tableId !== current.current.tableId)) {
      queue.current = [];
      window.clearTimeout(timer.current);
      show(view);
      return;
    }
    queue.current.push(view);
    if (queue.current.length > MAX_QUEUE) {
      queue.current = [];
      window.clearTimeout(timer.current);
      show(view);
      return;
    }
    pump();
  }, [view, pump, show]);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  return shown;
}
