import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY, type RememberedTable } from '../lib/remembered';
import { useYourTables } from './useYourTables';

const api = vi.hoisted(() => ({ tableExists: vi.fn() }));
vi.mock('@/shared/api', () => api);

const entry = (id: string, over: Partial<RememberedTable> = {}): RememberedTable => ({
  id,
  host: false,
  blinds: { small: 10, big: 20 },
  visitedAt: Date.now(),
  ...over,
});
const store = (list: RememberedTable[]) => localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as RememberedTable[];

beforeEach(() => {
  localStorage.clear();
  api.tableExists.mockReset().mockResolvedValue(true);
});

describe('useYourTables', () => {
  it('is empty, and asks the server nothing, when you have no tables', async () => {
    const { result } = renderHook(() => useYourTables('/'));
    expect(result.current.tables).toEqual([]);
    expect(api.tableExists).not.toHaveBeenCalled();
  });

  it('lists the tables that still exist', async () => {
    store([entry('AAAAAA'), entry('BBBBBB', { visitedAt: Date.now() - 1000 })]);
    const { result } = renderHook(() => useYourTables('/'));
    await waitFor(() => expect(result.current.tables.map((t) => t.id)).toEqual(['AAAAAA', 'BBBBBB']));
  });

  it('drops a table the server no longer has, for good', async () => {
    store([entry('AAAAAA'), entry('DEAD11', { visitedAt: Date.now() - 1000 })]);
    api.tableExists.mockImplementation(async (id: string) => id !== 'DEAD11');
    const { result } = renderHook(() => useYourTables('/'));
    await waitFor(() => expect(result.current.tables.map((t) => t.id)).toEqual(['AAAAAA']));
    expect(stored().map((t) => t.id)).toEqual(['AAAAAA']);
  });

  it('keeps a table when the check itself fails, since that says nothing about the table', async () => {
    store([entry('AAAAAA')]);
    api.tableExists.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useYourTables('/'));
    await waitFor(() => expect(result.current.tables).toHaveLength(1));
    expect(stored()).toHaveLength(1);
  });

  it('forgets a table you choose to forget', async () => {
    store([entry('AAAAAA'), entry('BBBBBB', { visitedAt: Date.now() - 1000 })]);
    const { result } = renderHook(() => useYourTables('/'));
    await waitFor(() => expect(result.current.tables).toHaveLength(2));
    act(() => result.current.forgetTable('AAAAAA'));
    expect(result.current.tables.map((t) => t.id)).toEqual(['BBBBBB']);
    expect(stored().map((t) => t.id)).toEqual(['BBBBBB']);
  });

  it('looks again when you move to another page, and not while you are at a table', async () => {
    const { result, rerender } = renderHook(({ path }) => useYourTables(path), { initialProps: { path: '/t/ABCDEF' } });
    store([entry('AAAAAA')]);
    rerender({ path: '/t/ABCDEF' });
    expect(api.tableExists).not.toHaveBeenCalled();
    expect(result.current.tables).toEqual([]);
    rerender({ path: '/' });
    await waitFor(() => expect(result.current.tables.map((t) => t.id)).toEqual(['AAAAAA']));
  });

  it('copes with storage that is damaged', async () => {
    localStorage.setItem(STORAGE_KEY, '{nonsense');
    const { result } = renderHook(() => useYourTables('/'));
    expect(result.current.tables).toEqual([]);
  });
});
