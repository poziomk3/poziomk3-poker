import type { DecisionReview, Verdict } from '@poker/review';

export const VERDICT_LABEL: Record<Verdict, string> = {
  good: 'Good',
  close: 'Close call',
  mistake: 'Mistake',
  info: 'Note',
};

export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** "You called 40 (all-in)", "You raised to 120", and so on. */
export function actionText(d: DecisionReview): string {
  const a = d.action;
  const allIn = a.allIn ? ' (all-in)' : '';
  if (a.type === 'fold') return 'You folded';
  if (a.type === 'check') return 'You checked';
  if (a.type === 'call') return `You called ${a.amount}${allIn}`;
  return `You ${d.toCall > 0 ? 'raised' : 'bet'} to ${a.to}${allIn}`;
}
