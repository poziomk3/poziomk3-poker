import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RangeGrid } from './RangeGrid';

const setup = (selected: string[] = []) => {
  const onChange = vi.fn();
  render(<RangeGrid label="Your range" selected={new Set(selected)} onChange={onChange} />);
  return onChange;
};
const last = (fn: ReturnType<typeof vi.fn>) => [...(fn.mock.lastCall![0] as Set<string>)].sort();

describe('RangeGrid', () => {
  it('shows all 169 hands and which of them are chosen', () => {
    setup(['AA', 'AKs']);
    expect(screen.getAllByRole('button')).toHaveLength(169);
    expect(screen.getByRole('button', { name: 'AA' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'KK' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('adds a hand on click and takes it away again', async () => {
    const onChange = setup(['AA']);
    await userEvent.click(screen.getByRole('button', { name: 'KK' }));
    expect(last(onChange)).toEqual(['AA', 'KK']);
    await userEvent.click(screen.getByRole('button', { name: 'AA' }));
    expect(last(onChange)).toEqual([]);
  });

  it('works from the keyboard', async () => {
    const onChange = setup();
    screen.getByRole('button', { name: 'QQ' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(last(onChange)).toEqual(['QQ']);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('paints several hands while dragging, all the same way as the first', () => {
    const onChange = setup(['AA']);
    const under = (hand: string) => screen.getByRole('button', { name: hand });
    const spy = vi.fn();
    document.elementFromPoint = spy;
    fireEvent.pointerDown(under('KK'), { button: 0 });
    spy.mockReturnValue(under('QQ'));
    fireEvent.pointerMove(screen.getByRole('group'), { clientX: 1, clientY: 1 });
    spy.mockReturnValue(under('JJ'));
    fireEvent.pointerMove(screen.getByRole('group'), { clientX: 2, clientY: 2 });
    expect(last(onChange)).toEqual(['AA', 'JJ', 'KK', 'QQ']);
    fireEvent.pointerUp(screen.getByRole('group'));
    // Once the button is up, moving does nothing.
    const calls = onChange.mock.calls.length;
    spy.mockReturnValue(under('TT'));
    fireEvent.pointerMove(screen.getByRole('group'), { clientX: 3, clientY: 3 });
    expect(onChange.mock.calls.length).toBe(calls);
    // @ts-expect-error restore jsdom's lack of the method
    delete document.elementFromPoint;
  });

  it('clears hands while dragging when the first one was already chosen', () => {
    const onChange = setup(['AA', 'KK', 'QQ']);
    const spy = vi.fn();
    document.elementFromPoint = spy;
    fireEvent.pointerDown(screen.getByRole('button', { name: 'AA' }), { button: 0 });
    spy.mockReturnValue(screen.getByRole('button', { name: 'KK' }));
    fireEvent.pointerMove(screen.getByRole('group'), { clientX: 1, clientY: 1 });
    expect(last(onChange)).toEqual(['QQ']);
    // @ts-expect-error restore jsdom's lack of the method
    delete document.elementFromPoint;
  });

  it('ignores a press of another mouse button', () => {
    const onChange = setup();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'AA' }), { button: 2 });
    expect(onChange).not.toHaveBeenCalled();
  });
});
