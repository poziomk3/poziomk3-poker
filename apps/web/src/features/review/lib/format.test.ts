import { describe, expect, it } from 'vitest';
import type { DecisionReview } from '@poker/review';
import { translator } from '../messages';
import { actionText as words, pct } from './format';

const actionText = (d: Parameters<typeof words>[0]) => words(d, translator());

const d = (action: DecisionReview['action'], toCall = 0) => ({ action, toCall }) as DecisionReview;

describe('review formatting', () => {
  it('rounds percentages', () => {
    expect(pct(0.3849)).toBe('38%');
    expect(pct(1)).toBe('100%');
  });

  it('describes your action', () => {
    expect(actionText(d({ type: 'fold', amount: 0, to: 0, allIn: false }))).toBe('You folded');
    expect(actionText(d({ type: 'check', amount: 0, to: 0, allIn: false }))).toBe('You checked');
    expect(actionText(d({ type: 'call', amount: 40, to: 40, allIn: true }))).toBe('You called 40 (all-in)');
  });

  it('says bet when nothing was to call, raise otherwise', () => {
    expect(actionText(d({ type: 'raise', amount: 60, to: 60, allIn: false }, 0))).toBe('You bet to 60');
    expect(actionText(d({ type: 'raise', amount: 120, to: 120, allIn: false }, 40))).toBe('You raised to 120');
  });
});
