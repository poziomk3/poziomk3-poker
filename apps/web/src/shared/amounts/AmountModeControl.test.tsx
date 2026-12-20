import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { AmountModeControl, AmountsProvider, useAmountMode, useAmounts } from './index';

const wrap =
  (mode: 'chips' | 'bb', bigBlind = 100) =>
  ({ children }: { children: ReactNode }) => (
    <AmountsProvider mode={mode} bigBlind={bigBlind}>
      {children}
    </AmountsProvider>
  );

afterEach(() => localStorage.clear());

describe('AmountModeControl', () => {
  it('marks the current mode and reports a choice', () => {
    const onChange = vi.fn();
    render(<AmountModeControl mode="chips" onChange={onChange} />);
    expect(screen.getByRole('radio', { name: 'Chips' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Big blinds' })).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByRole('radio', { name: 'Big blinds' }));
    expect(onChange).toHaveBeenCalledWith('bb');
  });
});

describe('useAmounts', () => {
  it('writes plain chips, grouped, without a provider', () => {
    const { result } = renderHook(() => useAmounts());
    expect(result.current.format(1200)).toBe('1,200');
    expect(result.current.toInput(250)).toBe(250);
  });

  it('writes big blinds when asked', () => {
    const { result } = renderHook(() => useAmounts(), { wrapper: wrap('bb') });
    expect(result.current.format(1000)).toBe('10 BB');
    expect(result.current.format(250)).toBe('2.5 BB');
    expect(result.current.toInput(250)).toBe(2.5);
    expect(result.current.fromInput(2.5)).toBe(250);
  });

  it('rounds typed chips to whole chips', () => {
    const { result } = renderHook(() => useAmounts(), { wrapper: wrap('chips') });
    expect(result.current.fromInput(10.6)).toBe(11);
    expect(result.current.fromInput(-3)).toBe(0);
  });
});

describe('useAmountMode', () => {
  it('starts on chips and remembers a change', () => {
    const first = renderHook(() => useAmountMode());
    expect(first.result.current[0]).toBe('chips');
    first.result.current[1]('bb');
    first.rerender();
    expect(first.result.current[0]).toBe('bb');
    const again = renderHook(() => useAmountMode());
    expect(again.result.current[0]).toBe('bb');
  });
});
