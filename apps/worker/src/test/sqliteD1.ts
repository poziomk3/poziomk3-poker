/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MIGRATIONS = fileURLToPath(new URL('../../migrations/', import.meta.url).href);

/**
 * A D1 stand-in for tests: the same prepare/bind/first/run calls, answered by a real in-memory SQLite that has had
 * the migrations applied, so the SQL we ship is what the tests run.
 */
export function sqliteD1(): D1Database {
  const db = new DatabaseSync(':memory:');
  for (const file of readdirSync(MIGRATIONS).sort()) db.exec(readFileSync(MIGRATIONS + file, 'utf8'));
  /** D1 numbers its placeholders (`?1`, `?2`, and `?3` may appear twice). SQLite in Node wants plain `?`, so expand. */
  const plain = (sql: string, args: unknown[]) => {
    const used: unknown[] = [];
    const text = sql.replace(/\?(\d+)/g, (_, n: string) => (used.push(args[Number(n) - 1] ?? null), '?'));
    return { text, args: used.length ? used : args };
  };
  const statement = (sql: string, args: unknown[] = []) => {
    const run = <T>(use: (q: ReturnType<DatabaseSync['prepare']>, a: never[]) => T) => {
      const p = plain(sql, args);
      return use(db.prepare(p.text), p.args as never[]);
    };
    return {
      bind: (...next: unknown[]) => statement(sql, next),
      first: async () => run((q, a) => q.get(...a)) ?? null,
      run: async () => ({ success: true, meta: { changes: Number(run((q, a) => q.run(...a)).changes) } }),
      all: async () => ({ results: run((q, a) => q.all(...a)) }),
    };
  };
  return { prepare: (sql: string) => statement(sql) } as unknown as D1Database;
}
