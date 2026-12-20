import { createMessages } from '@/shared/i18n';

export const { useText, translator } = createMessages({
  en: {
    'hub.title': 'GTO trainer',
    'hub.lead':
      'Study the maths and the strategy behind good poker. The tools open here one by one, and the ones still being built are marked.',
    'tool.open': 'Open',
    'tool.soon': 'Soon',
    'tool.math.title': 'Bet-sizing maths',
    'tool.math.text': 'Pot odds, minimum defence, bluff frequency and stack-to-pot ratio for any bet.',
    'tool.equity.title': 'Equity calculator',
    'tool.equity.text': 'Your hand or range against theirs, on any board.',
    'tool.ranges.title': 'Range study',
    'tool.ranges.text': 'Preflop ranges by position, action and stack depth, on a 13x13 grid.',
    'tool.drills.title': 'Drills',
    'tool.drills.text': 'Pick an action in a spot and see how it compares to the solver.',
    'tool.import.title': 'Hand import',
    'tool.import.text': 'Upload hands from other sites and see where you went wrong.',

    'math.back': 'All tools',
    'math.title': 'Bet-sizing maths',
    'math.lead':
      'Type a pot and a bet to see what a call needs, how often you must defend, and how often a bluff has to work.',
    'calc.title': 'Calculator',
    'calc.pot': 'Pot before the bet',
    'calc.bet': 'Bet',
    'calc.stack': 'Effective stack (optional)',
    'calc.hint': 'Any unit works: chips, dollars or big blinds.',
    'calc.empty': 'Enter a pot and a bet to see the numbers.',
    'calc.size': '{n} of the pot',
    'calc.sizes': 'Bet size',
    'stat.equity': 'Equity needed to call',
    'stat.equity.hint': 'The share of the pot your hand must win, on average, for a call to break even.',
    'stat.odds': 'Pot odds',
    'stat.odds.hint': 'What you can win for each unit you put in.',
    'stat.mdf': 'Minimum defence',
    'stat.mdf.hint': 'How often a hand must continue, so that bluffing with any hand cannot profit.',
    'stat.alpha': 'Bluff break-even',
    'stat.alpha.hint': 'How often a pure bluff has to work to pay off.',
    'stat.bluffs': 'Bluffs in a balanced range',
    'stat.bluffs.hint': 'The share of your river bets that can be bluffs, so the caller is indifferent.',
    'stat.spr': 'Stack-to-pot ratio',
    'stat.spr.hint': 'The stack divided by the pot.',
    'fmt.percent': '{n, number}%',
    'fmt.odds': '{n, number} to 1',
    'fmt.number': '{n, number}',

    'sizes.title': 'How the numbers change with bet size',
    'sizes.caption':
      'For the pot above. Bigger bets need less defence and allow more bluffs, but a call needs more equity.',
    'col.size': 'Size',
    'col.bet': 'Bet',
    'col.equity': 'Equity needed',
    'col.mdf': 'Defend',
    'col.bluffs': 'Bluffs',

    'guide.title': 'The formulas',
    'guide.legend': 'P is the pot before the bet. B is the bet.',
    'guide.equity.name': 'Equity needed to call',
    'guide.equity.formula': 'B ÷ (P + 2B)',
    'guide.equity.text':
      'Calling costs B and the pot ends up at P + 2B. If your hand wins more often than that share of the time, calling makes money.',
    'guide.mdf.name': 'Minimum defence frequency',
    'guide.mdf.formula': 'P ÷ (P + B)',
    'guide.mdf.text':
      'If you fold more often than this, a bluff with any two cards shows a profit. A bigger bet lets you fold more.',
    'guide.alpha.name': 'Bluff break-even (alpha)',
    'guide.alpha.formula': 'B ÷ (P + B)',
    'guide.alpha.text': 'A bluff risks B to win P, so it must work this often. It is one minus the minimum defence.',
    'guide.bluffs.name': 'Bluffs in a balanced range',
    'guide.bluffs.formula': 'B ÷ (P + 2B)',
    'guide.bluffs.text':
      'On the last street, a betting range with this share of bluffs leaves the caller exactly indifferent. Bigger bets support more bluffs.',
    'guide.spr.name': 'Stack-to-pot ratio (SPR)',
    'guide.spr.formula': 'stack ÷ P',
    'guide.spr.text':
      'A low ratio means one bet can put you all-in, so strong hands commit easily. A high ratio leaves room for several bets, so hand strength matters more.',
  },
});

export type Text = ReturnType<typeof translator>;
