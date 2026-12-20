import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useReviewPreference } from './useReviewPreference';

beforeEach(() => localStorage.clear());

describe('useReviewPreference', () => {
  it('is on by default', () => {
    expect(renderHook(() => useReviewPreference()).result.current[0]).toBe(true);
  });

  it('remembers the choice in this browser', () => {
    const { result } = renderHook(() => useReviewPreference());
    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem('poker.review')).toBe('off');
    expect(renderHook(() => useReviewPreference()).result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(localStorage.getItem('poker.review')).toBe('on');
  });
});
