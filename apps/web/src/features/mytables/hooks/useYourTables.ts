import { useCallback, useEffect, useState } from 'react';
import { tableExists } from '@/shared/api';
import { type RememberedTable, forget } from '../lib/remembered';
import { loadTables, saveTables } from './storage';

/**
 * The tables you have been to that still exist. Looked at again whenever you move to another page, and the ones the
 * server no longer knows are dropped for good. While you are at a table nothing is checked, as the list is not shown.
 */
export function useYourTables(path: string) {
  const [tables, setTables] = useState<RememberedTable[]>([]);
  const atTable = path.startsWith('/t/');

  useEffect(() => {
    if (atTable) return;
    let current = true;
    const stored = loadTables();
    if (!stored.length) return setTables([]);
    // A failed request says nothing about the table, so only a clear "no such table" removes it.
    Promise.all(stored.map((t) => tableExists(t.id).catch(() => true))).then((alive) => {
      if (!current) return;
      const live = stored.filter((_, i) => alive[i]);
      if (live.length !== stored.length) saveTables(live);
      setTables(live);
    });
    return () => void (current = false);
  }, [path, atTable]);

  const forgetTable = useCallback((id: string) => {
    saveTables(forget(loadTables(), id));
    setTables((list) => forget(list, id));
  }, []);

  return { tables, forgetTable };
}
