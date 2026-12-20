import { describe, expect, it } from 'vitest';
import { MAX_AGE_MS, MAX_TABLES, type RememberedTable, forget, parseTables, remember } from './remembered';

const NOW = 1_800_000_000_000;
const table = (id: string, over: Partial<RememberedTable> = {}): RememberedTable => ({
  id,
  host: false,
  blinds: { small: 10, big: 20 },
  visitedAt: NOW,
  ...over,
});

describe('parseTables', () => {
  it('reads a saved list, newest first', () => {
    const raw = JSON.stringify([table('AAAAAA', { visitedAt: NOW - 5 }), table('BBBBBB', { visitedAt: NOW - 1 })]);
    expect(parseTables(raw, NOW).map((t) => t.id)).toEqual(['BBBBBB', 'AAAAAA']);
  });

  it('is an empty list when nothing is stored, or the text is not JSON, or not a list', () => {
    expect(parseTables(null, NOW)).toEqual([]);
    expect(parseTables('', NOW)).toEqual([]);
    expect(parseTables('{oops', NOW)).toEqual([]);
    expect(parseTables('{"id":"AAAAAA"}', NOW)).toEqual([]);
  });

  it('drops entries that are damaged or were edited by hand', () => {
    const raw = JSON.stringify([
      table('GOOD11'),
      table('bad'),
      table('lower1'),
      { ...table('NOHOST'), host: 'yes' },
      { ...table('NOTIME'), visitedAt: 'yesterday' },
      { ...table('NOBLND'), blinds: undefined },
      { ...table('ZEROBB'), blinds: { small: 0, big: 0 } },
      { ...table('NANBB1'), blinds: { small: 1, big: null } },
      null,
      42,
      'AAAAAA',
    ]);
    expect(parseTables(raw, NOW).map((t) => t.id)).toEqual(['GOOD11']);
  });

  it('drops tables not visited for days, since the server will have deleted them', () => {
    const raw = JSON.stringify([table('FRESH1'), table('STALE1', { visitedAt: NOW - MAX_AGE_MS - 1 })]);
    expect(parseTables(raw, NOW).map((t) => t.id)).toEqual(['FRESH1']);
  });

  it('keeps one entry per table and no more than the limit', () => {
    const dup = JSON.stringify([table('AAAAAA'), table('AAAAAA')]);
    expect(parseTables(dup, NOW)).toHaveLength(1);
    const many = JSON.stringify(Array.from({ length: 20 }, (_, i) => table(`T${String(i).padStart(5, '0')}`)));
    expect(parseTables(many, NOW)).toHaveLength(MAX_TABLES);
  });
});

describe('remember and forget', () => {
  it('puts the visited table first and replaces an older entry for it', () => {
    const list = [table('AAAAAA', { visitedAt: NOW - 10 }), table('BBBBBB', { visitedAt: NOW - 20 })];
    const next = remember(list, table('BBBBBB', { visitedAt: NOW, host: true }));
    expect(next.map((t) => t.id)).toEqual(['BBBBBB', 'AAAAAA']);
    expect(next[0]!.host).toBe(true);
  });

  it('pushes the oldest out when the list is full', () => {
    const full = Array.from({ length: MAX_TABLES }, (_, i) =>
      table(`T${String(i).padStart(5, '0')}`, { visitedAt: NOW - 100 - i }),
    );
    const next = remember(full, table('NEWONE', { visitedAt: NOW }));
    expect(next).toHaveLength(MAX_TABLES);
    expect(next[0]!.id).toBe('NEWONE');
    expect(next.map((t) => t.id)).not.toContain(full.at(-1)!.id);
  });

  it('does not change the list it was given', () => {
    const list = [table('AAAAAA')];
    remember(list, table('BBBBBB'));
    forget(list, 'AAAAAA');
    expect(list).toHaveLength(1);
  });

  it('forgets one table and leaves the rest', () => {
    expect(forget([table('AAAAAA'), table('BBBBBB')], 'AAAAAA').map((t) => t.id)).toEqual(['BBBBBB']);
    expect(forget([table('AAAAAA')], 'ZZZZZZ')).toHaveLength(1);
  });
});
