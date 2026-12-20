import type { HandRecordView, HistoryAction } from '@poker/table';
import type { Format } from '@/shared/amounts';
import type { Text } from '../messages';

export type Street = 'preflop' | 'flop' | 'turn' | 'river';
export type ActionKind = 'fold' | 'check' | 'call' | 'bet' | 'raise';

/** The board cards that appeared on a given street. */
export function boardForStreet(board: HandRecordView['board'], street: Street): HandRecordView['board'] {
  if (street === 'preflop') return [];
  if (street === 'flop') return board.slice(0, 3);
  return street === 'turn' ? board.slice(3, 4) : board.slice(4, 5);
}

/** An engine "raise" with nothing to call is a bet. `facing` is the amount to call before the action. */
export function actionKind(a: HistoryAction, facing: number): ActionKind {
  return a.action === 'raise' ? (facing === 0 ? 'bet' : 'raise') : a.action;
}

/** What a player did, as a short phrase that follows their name ("calls 40"). */
export function actionText(a: HistoryAction, kind: ActionKind, t: Text, fmt: Format): string {
  switch (kind) {
    case 'fold':
      return t('action.fold');
    case 'check':
      return t('action.check');
    case 'call':
      return t('action.call', { amount: fmt(a.amount) });
    case 'bet':
      return t('action.bet', { amount: fmt(a.to) });
    default:
      return t('action.raise', { amount: fmt(a.to) });
  }
}
