import type { DecisionReview } from '@poker/review';
import type { Format } from '@/shared/amounts';
import type { Text } from '../messages';

export const pct = (x: number) => `${Math.round(x * 100)}%`;

/** "You called 40 (all-in)", "You raised to 120", and so on. */
export function actionText(d: DecisionReview, t: Text, fmt: Format): string {
  const a = d.action;
  const allIn = a.allIn;
  if (a.type === 'fold') return t('you.fold');
  if (a.type === 'check') return t('you.check');
  if (a.type === 'call') return t(allIn ? 'you.callAllIn' : 'you.call', { amount: fmt(a.amount) });
  const raised = d.toCall > 0;
  return t(raised ? (allIn ? 'you.raiseAllIn' : 'you.raise') : allIn ? 'you.betAllIn' : 'you.bet', { to: fmt(a.to) });
}
