import { createMessages } from '@/shared/i18n';

/**
 * The review screens' own words. The sentences of the review itself (headlines, takeaways, stat labels, the assumed
 * ranges) still come from `@poker/review` in English: turning those into keys and values is a separate step.
 */
export const { useText, translator } = createMessages({
  en: {
    title: 'Hand #{n, number} review',
    'toast.open': 'Open the full hand review',
    'toast.dismiss': 'Dismiss review',
    'toast.details': 'Details',
    'panel.turnOff': 'Turn off',
    'panel.noteTitle': 'Math check',
    'panel.note': 'not solver output · uses only what you knew in this hand',
    'panel.none': 'You made no decisions in this hand.',

    'count.good': '{n, number} good',
    'count.close': '{n, number} close',
    'count.mistake': '{n, plural, one {# mistake} other {# mistakes}}',

    'grade.none': 'Nothing to rate',
    'grade.clean': 'Clean',
    'grade.solid': 'Solid',
    'grade.mixed': 'Mixed',
    'grade.costly': 'Costly',

    'verdict.good': 'Good',
    'verdict.close': 'Close call',
    'verdict.mistake': 'Mistake',
    'verdict.info': 'Note',

    'street.preflop': 'Preflop',
    'street.flop': 'Flop',
    'street.turn': 'Turn',
    'street.river': 'River',

    'you.fold': 'You folded',
    'you.check': 'You checked',
    'you.call': 'You called {amount, number}',
    'you.callAllIn': 'You called {amount, number} (all-in)',
    'you.bet': 'You bet to {to, number}',
    'you.betAllIn': 'You bet to {to, number} (all-in)',
    'you.raise': 'You raised to {to, number}',
    'you.raiseAllIn': 'You raised to {to, number} (all-in)',

    'how.show': 'Show how this was estimated',
    'how.hide': 'Hide how this was estimated',
    'how.ranges': 'Assumed opponent ranges',
    'how.notes': 'Notes',

    'showdown.title': 'Showdown',
    'showdown.hand': '{hand} · {start}, a top {percent, number}% hand',
    'showdown.equity': 'Your equity against what they actually held:',

    'equity.title': 'Your equity {equity}',
    'equity.titleNeeded': 'Your equity {equity}, needed {needed}',
  },
});

export type Text = ReturnType<typeof translator>;
