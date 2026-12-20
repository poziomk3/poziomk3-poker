import { renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useHotkey } from './useHotkey';

describe('useHotkey', () => {
  it('reports plain key presses in lower case', async () => {
    const onKey = vi.fn();
    renderHook(() => useHotkey(onKey, true));
    await userEvent.keyboard('F');
    expect(onKey).toHaveBeenCalledWith('f');
  });

  it('ignores keys while typing in an input and keys with modifiers', async () => {
    const onKey = vi.fn();
    renderHook(() => useHotkey(onKey, true));
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    await userEvent.keyboard('f');
    input.blur();
    await userEvent.keyboard('{Control>}f{/Control}');
    expect(onKey).not.toHaveBeenCalled();
    input.remove();
  });

  it('does nothing while inactive and stops listening after unmount', async () => {
    const onKey = vi.fn();
    const { rerender, unmount } = renderHook(({ on }) => useHotkey(onKey, on), { initialProps: { on: false } });
    await userEvent.keyboard('f');
    expect(onKey).not.toHaveBeenCalled();
    rerender({ on: true });
    await userEvent.keyboard('f');
    expect(onKey).toHaveBeenCalledTimes(1);
    unmount();
    await userEvent.keyboard('f');
    expect(onKey).toHaveBeenCalledTimes(1);
  });
});
