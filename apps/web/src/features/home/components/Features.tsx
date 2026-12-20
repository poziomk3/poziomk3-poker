import { ClipboardCheck, Coins, Crown, Sparkles, UserRound, Users } from 'lucide-react';
import { Section } from './Section';
import s from './Features.module.css';

const FEATURES = [
  {
    icon: Users,
    title: 'Private tables in seconds',
    text: 'Two to nine seats, your blinds and stacks, a turn timer, and refills if you want them.',
  },
  {
    icon: UserRound,
    title: 'Guests welcome',
    text: 'Friends join from the link with just a name. Signing in with Google is optional for them.',
  },
  {
    icon: Sparkles,
    title: 'Feels like a real table',
    text: 'Animated dealing and chips, sounds, a turn bar, and emotes (including a freezing one).',
  },
  {
    icon: ClipboardCheck,
    title: 'A review after every hand',
    text: 'A private math check of your decisions, using only what you could see. Switch it off any time.',
  },
  {
    icon: Crown,
    title: 'You run the table',
    text: 'Change blinds mid-game, remove players, and look back through the hand history.',
  },
  {
    icon: Coins,
    title: 'Play money only',
    text: 'Everyone starts with the same stack. Nothing to deposit, nothing to cash out.',
  },
];

export function Features() {
  return (
    <Section id="features" eyebrow="What you get" title="Everything for a home game, nothing you have to set up.">
      <div className={s.grid}>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <article key={title} className={s.card}>
            <span className={s.icon}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}
