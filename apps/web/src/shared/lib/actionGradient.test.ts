import { describe, expect, it } from 'vitest';
import { actionGradient } from './actionGradient';

describe('actionGradient', () => {
  it('is one flat colour when a hand always takes one action', () => {
    expect(actionGradient(['fold', 'raise'], [0, 1])).toBe('var(--a-raise)');
    expect(actionGradient(['fold', 'raise'], [1, 0])).toBe('var(--a-fold)');
  });

  it('splits the square side by side by how often each action is taken', () => {
    expect(actionGradient(['fold', 'call', 'raise'], [0.2, 0.3, 0.5])).toBe(
      'linear-gradient(to right, var(--a-fold) 0% 20%, var(--a-call) 20% 50%, var(--a-raise) 50% 100%)',
    );
  });

  it('skips an action that is never taken', () => {
    expect(actionGradient(['fold', 'call', 'raise'], [0.5, 0, 0.5])).toBe(
      'linear-gradient(to right, var(--a-fold) 0% 50%, var(--a-raise) 50% 100%)',
    );
  });

  it('fills the square even when the shares are a little off one', () => {
    const g = actionGradient(['fold', 'raise'], [0.3, 0.69]);
    expect(g).toContain('var(--a-raise) 30.3% 100%');
  });

  it('falls back to the first action when nothing is taken', () => {
    expect(actionGradient(['call', 'raise'], [0, 0])).toBe('var(--a-call)');
    expect(actionGradient([], [])).toBe('var(--a-fold)');
  });
});
