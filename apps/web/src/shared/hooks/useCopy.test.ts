import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCopy } from './useCopy';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useCopy', () => {
  it('writes to the clipboard and says copied for a moment', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const { result } = renderHook(() => useCopy());
    expect(result.current.copied).toBe(false);
    await act(async () => result.current.copy('QQ+, AKs'));
    expect(writeText).toHaveBeenCalledWith('QQ+, AKs');
    expect(result.current.copied).toBe(true);
    act(() => void vi.advanceTimersByTime(1600));
    expect(result.current.copied).toBe(false);
  });

  it('does nothing where there is no clipboard', async () => {
    vi.stubGlobal('navigator', {});
    const { result } = renderHook(() => useCopy());
    await act(async () => result.current.copy('AA'));
    expect(result.current.copied).toBe(false);
  });
});
