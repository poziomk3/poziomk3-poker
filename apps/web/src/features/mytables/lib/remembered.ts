export interface RememberedTable {
  id: string;
  /** Whether you created it. */
  host: boolean;
  blinds: { small: number; big: number };
  /** Epoch ms of the last visit. */
  visitedAt: number;
}

export const STORAGE_KEY = 'poker.tables';
/** More than this and the list stops being a shortcut. */
export const MAX_TABLES = 8;
/** Tables are deleted on the server after a few idle hours, so an old entry is almost certainly dead. */
export const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

const ID = /^[A-Z0-9]{6}$/;
const isMoney = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

function valid(x: unknown): x is RememberedTable {
  if (!x || typeof x !== 'object') return false;
  const t = x as Partial<RememberedTable>;
  return (
    typeof t.id === 'string' &&
    ID.test(t.id) &&
    typeof t.host === 'boolean' &&
    typeof t.visitedAt === 'number' &&
    Number.isFinite(t.visitedAt) &&
    !!t.blinds &&
    isMoney(t.blinds.small) &&
    isMoney(t.blinds.big)
  );
}

const newestFirst = (a: RememberedTable, b: RememberedTable) => b.visitedAt - a.visitedAt;

/** Reads what the browser stored. Anything damaged, hand-edited or too old is dropped rather than trusted. */
export function parseTables(raw: string | null, now: number): RememberedTable[] {
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  return data
    .filter(valid)
    .filter((t) => now - t.visitedAt <= MAX_AGE_MS && !seen.has(t.id) && !!seen.add(t.id))
    .sort(newestFirst)
    .slice(0, MAX_TABLES);
}

/** Puts a table at the top of the list, replacing an older entry for the same table. */
export function remember(list: RememberedTable[], entry: RememberedTable): RememberedTable[] {
  return [entry, ...list.filter((t) => t.id !== entry.id)].sort(newestFirst).slice(0, MAX_TABLES);
}

export const forget = (list: RememberedTable[], id: string): RememberedTable[] => list.filter((t) => t.id !== id);
