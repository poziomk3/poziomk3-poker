import { createMessages } from '@/shared/i18n';

export const { useText } = createMessages({
  en: {
    title: 'Host controls',
    settings: 'Table settings',
    'settings.inHand':
      "The hand in progress keeps its blinds. Changes apply from the next hand. Nobody's chips change.",
    'settings.save': 'Save settings',
    'settings.saved': 'Saved ✓',
    players: 'Players',
    'players.inHand':
      'Removing a player mid-hand folds their hand when their turn comes and takes their chips out of the game.',
    'players.note': 'Removed players cannot sit down again.',
    host: 'Host',
    leaving: 'leaving after this hand',
    offline: 'offline',
    remove: 'Remove',
    cancel: 'Cancel',
  },
});
