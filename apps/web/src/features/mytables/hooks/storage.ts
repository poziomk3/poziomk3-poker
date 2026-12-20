import { type RememberedTable, STORAGE_KEY, parseTables } from '../lib/remembered';

/** The browser may refuse storage (private mode, full disk). Remembering tables is a convenience, never worth an error. */
export function loadTables(now = Date.now()): RememberedTable[] {
  try {
    return parseTables(localStorage.getItem(STORAGE_KEY), now);
  } catch {
    return [];
  }
}

export function saveTables(list: RememberedTable[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* nothing to do */
  }
}
