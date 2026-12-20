import { createMessages } from '@/shared/i18n';

export const { useText, translator } = createMessages({
  en: {
    title: 'Hand history',
    empty: 'No finished hands yet.',
    allIn: 'all-in',
    you: '(you)',
    'blind.small': 'SB',
    'blind.big': 'BB',
    'street.preflop': 'preflop',
    'street.flop': 'flop',
    'street.turn': 'turn',
    'street.river': 'river',
    'action.fold': 'folds',
    'action.check': 'checks',
    'action.call': 'calls {amount, number}',
    'action.bet': 'bets {amount, number}',
    'action.raise': 'raises to {amount, number}',
  },
});

export type Text = ReturnType<typeof translator>;
