import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeView } from '@/test/fixtures';
import { STORAGE_KEY, type RememberedTable } from '../lib/remembered';
import { useRememberTable } from './useRememberTable';

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as RememberedTable[];

beforeEach(() => localStorage.clear());

describe('useRememberTable', () => {
  it('writes nothing until the table has loaded', () => {
    renderHook(() => useRememberTable(null, 'p0'));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('remembers the table with its blinds, marked as yours when you are the host', () => {
    renderHook(() => useRememberTable(makeView({ tableId: 'ABCDEF', hostId: 'p0' }), 'p0'));
    expect(stored()).toEqual([
      { id: 'ABCDEF', host: true, blinds: { small: 10, big: 20 }, visitedAt: expect.any(Number) },
    ]);
  });

  it('does not mark a table as yours when someone else is the host', () => {
    renderHook(() => useRememberTable(makeView({ tableId: 'ABCDEF', hostId: 'someone-else' }), 'p0'));
    expect(stored()[0]!.host).toBe(false);
  });

  it('keeps one entry per table however often the view changes', () => {
    const { rerender } = renderHook(({ view }) => useRememberTable(view, 'p0'), {
      initialProps: { view: makeView({ tableId: 'ABCDEF' }) },
    });
    rerender({ view: makeView({ tableId: 'ABCDEF', pot: 50 }) });
    rerender({ view: makeView({ tableId: 'ABCDEF', pot: 80 }) });
    expect(stored()).toHaveLength(1);
  });

  it('adds a second table without losing the first', () => {
    renderHook(() => useRememberTable(makeView({ tableId: 'AAAAAA' }), 'p0'));
    renderHook(() => useRememberTable(makeView({ tableId: 'BBBBBB' }), 'p0'));
    expect(
      stored()
        .map((t) => t.id)
        .sort(),
    ).toEqual(['AAAAAA', 'BBBBBB']);
  });
});
