import { ArrowDown } from 'lucide-react';
import { Link } from '@/shared/router';
import { LinkButton, PlayingCard } from '@/shared/ui';
import s from './Hero.module.css';

/** The first screen: what p3poker is, and the two ways in. */
export function Hero() {
  return (
    <div className={s.hero}>
      <div className={s.cards} aria-hidden="true">
        <span className={s.card}>
          <PlayingCard card="As" size="lg" />
        </span>
        <span className={s.card}>
          <PlayingCard card="Kh" size="lg" />
        </span>
      </div>
      <p className={s.badge}>Free to play · play money only</p>
      <h1>Poker night, no setup.</h1>
      <p className={s.lead}>
        Create a private No-Limit Hold'em table in seconds and send your friends a link. They sit down as guests, you
        play, and afterwards the app tells you where the maths says you went wrong.
      </p>
      <div className={s.actions}>
        <LinkButton variant="gold" href="/#play">
          Start a table
        </LinkButton>
        <Link href="/#trainer" className={s.secondary}>
          See the GTO trainer
        </Link>
      </div>
      <Link href="/#how-it-works" className={s.down} aria-label="Scroll to how it works">
        <ArrowDown aria-hidden="true" />
      </Link>
    </div>
  );
}
