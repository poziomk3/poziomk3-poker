import { useEffect } from 'react';
import type { TableView } from '@poker/table';
import { remember } from '../lib/remembered';
import { loadTables, saveTables } from './storage';

/** While you are at a table, keeps it on the "Your tables" list so you can find your way back. */
export function useRememberTable(view: TableView | null, userId: string) {
  const id = view?.tableId;
  const host = view ? view.hostId === userId : false;
  const small = view?.settings.blinds.small;
  const big = view?.settings.blinds.big;
  useEffect(() => {
    if (!id || !small || !big) return;
    saveTables(remember(loadTables(), { id, host, blinds: { small, big }, visitedAt: Date.now() }));
  }, [id, host, small, big]);
}
