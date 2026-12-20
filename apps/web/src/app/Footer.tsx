import { Link } from '@/shared/router';
import s from './Footer.module.css';

/** The bottom of every page except a table. */
export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.about}>
          <img src="/brand/p3poker-logo.svg" alt="p3poker" width={104} height={28} />
          <p>Poker night with friends in your browser. Play money, private tables, no setup.</p>
        </div>
        <nav className={s.col} aria-label="Play">
          <h2>Play</h2>
          <Link href="/#play">Create a table</Link>
          <Link href="/#play">Join with a code</Link>
          <Link href="/#features">What you get</Link>
        </nav>
        <nav className={s.col} aria-label="Learn">
          <h2>Learn</h2>
          <Link href="/#trainer">GTO trainer (coming soon)</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#faq">Questions</Link>
        </nav>
        <nav className={s.col} aria-label="You">
          <h2>You</h2>
          <Link href="/account">Your account</Link>
        </nav>
      </div>
      <p className={s.fine}>
        Play money only. p3poker is not a gambling site and nothing here can be cashed out. &copy;{' '}
        {new Date().getFullYear()} p3poker
      </p>
    </footer>
  );
}
