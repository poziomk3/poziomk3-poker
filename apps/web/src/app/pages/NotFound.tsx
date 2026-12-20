import { LinkButton } from '@/shared/ui';
import s from './NotFound.module.css';

/** Shown for any address the app does not know. */
export function NotFound() {
  return (
    <main className={s.page}>
      <p className={s.code}>404</p>
      <h1>This hand was folded.</h1>
      <p className="u-muted">There is nothing at this address. Check the link, or head back to the lobby.</p>
      <div className={s.back}>
        <LinkButton variant="gold" href="/">
          Back to p3poker
        </LinkButton>
      </div>
    </main>
  );
}
