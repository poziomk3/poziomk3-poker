import { createMessages } from '@/shared/i18n';

/** The words on the landing page. Keys are `area.part`; the lists (faq, features, steps, planned) are numbered by id. */
export const { useText } = createMessages({
  en: {
    'hero.badge': 'Free to play · play money only',
    'hero.title': 'Poker night, no setup.',
    'hero.lead':
      "Create a private No-Limit Hold'em table in seconds and send your friends a link. They sit down as guests, you play, and afterwards the app tells you where the maths says you went wrong.",
    'hero.start': 'Start a table',
    'hero.trainer': 'See the GTO trainer',
    'hero.scroll': 'Scroll to how it works',

    'play.eyebrow': 'Play',
    'play.title': 'Take a seat.',
    'play.create.title': 'Create a table',
    'play.create.needsGoogle': 'Creating a table requires signing in with Google.',
    'play.create.signIn': 'Sign in with Google',
    'play.create.busy': 'Creating…',
    'play.create.submit': 'Create table',
    'play.join.title': 'Join a table',
    'play.join.placeholder': 'Table code, e.g. 9NKK3P',
    'play.join.submit': 'Join',
    'play.join.hint': 'No account needed. You can join as a guest.',

    'how.eyebrow': 'How it works',
    'how.title': 'From idea to first hand in under a minute.',
    'how.signin.title': 'Sign in with Google',
    'how.signin.text': 'Only the host needs an account. It takes one click.',
    'how.rules.title': 'Set the rules',
    'how.rules.text': 'Seats, blinds, starting stack, turn timer and whether refills are allowed.',
    'how.link.title': 'Send the link',
    'how.link.text': 'Friends open it and sit down as guests. No sign-up, no download.',
    'how.play.title': 'Play, then review',
    'how.play.text': 'After each hand you get a private check of your decisions, if you want it.',

    'features.eyebrow': 'What you get',
    'features.title': 'Everything for a home game, nothing you have to set up.',
    'features.tables.title': 'Private tables in seconds',
    'features.tables.text': 'Two to nine seats, your blinds and stacks, a turn timer, and refills if you want them.',
    'features.guests.title': 'Guests welcome',
    'features.guests.text': 'Friends join from the link with just a name. Signing in with Google is optional for them.',
    'features.feel.title': 'Feels like a real table',
    'features.feel.text': 'Animated dealing and chips, sounds, a turn bar, and emotes (including a freezing one).',
    'features.review.title': 'A review after every hand',
    'features.review.text':
      'A private math check of your decisions, using only what you could see. Switch it off any time.',
    'features.host.title': 'You run the table',
    'features.host.text': 'Change blinds mid-game, remove players, and look back through the hand history.',
    'features.money.title': 'Play money only',
    'features.money.text': 'Everyone starts with the same stack. Nothing to deposit, nothing to cash out.',

    'trainer.eyebrow': 'In progress',
    'trainer.title': 'A GTO trainer, built into the same place.',
    'trainer.lead':
      'The tables came first. The trainer is next on the list: study ranges, practise decisions and see how your play compares to game-theory-optimal strategy.',
    'trainer.status': 'The maths tools are open. The rest is being built.',
    'trainer.planned.ranges': 'Preflop ranges by position and stack depth',
    'trainer.planned.sizes': 'Bet sizes, and why the solver picks them',
    'trainer.planned.maths': 'Pot odds, minimum defence and the other formulas, explained (open now)',
    'trainer.planned.drills': 'Scenario drills with instant feedback',
    'trainer.planned.progress': 'Progress tracking across sessions',
    'trainer.planned.import': 'Importing hand histories from other sites',
    'trainer.open': 'Open the trainer',
    'trainer.chart': 'Illustration of a chart of starting hands, strongest in green',
    'trainer.caption':
      'Illustration: starting hands ordered by raw strength. Real ranges by position are what the trainer will teach.',

    'faq.eyebrow': 'Questions',
    'faq.title': 'Quick answers.',
    'faq.money.q': 'Is this real money?',
    'faq.money.a': 'No. Everyone gets play chips from the host. There are no deposits, no prizes and no cashing out.',
    'faq.account.q': 'Do my friends need an account?',
    'faq.account.a':
      'No. They open your link, type a name and sit down. Only the person who creates the table signs in with Google.',
    'faq.players.q': 'How many people can play?',
    'faq.players.a': "Two to nine at one table, No-Limit Hold'em, with the blinds, stack and turn timer you choose.",
    'faq.solver.q': 'Is the hand review a solver?',
    'faq.solver.a':
      'Not yet. It is a "math check": it estimates your equity against what the opponents showed and compares it with the pot odds. A solver-based preflop check is planned.',
    'faq.privacy.q': 'Can other players see my review?',
    'faq.privacy.a': 'No. It is private, built only from what you could see during the hand, and you can turn it off.',
    'faq.phone.q': 'Does it work on a phone?',
    'faq.phone.a': 'Yes, in the browser. Nothing to install.',

    'band.title': 'Your seat is waiting.',
    'band.text': 'Make a table, share the link, and deal the first hand. It takes less time than finding the cards.',
    'band.start': 'Start a table',
  },
});
