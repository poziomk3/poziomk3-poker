import { googleLoginUrl } from '@/shared/api';
import { LinkButton, Panel } from '@/shared/ui';
import s from './Account.module.css';

/** What /account shows to someone who is not signed in. */
export function SignedOut() {
  return (
    <main className={s.page}>
      <Panel>
        <h1 className={s.title}>Your account</h1>
        <p className="u-muted">
          Sign in with Google to keep a name and picture across devices and to create tables. Friends who only join a
          table as guests get a simple profile once they have sat down.
        </p>
        <LinkButton variant="gold" href={googleLoginUrl('/account')}>
          Sign in with Google
        </LinkButton>
      </Panel>
    </main>
  );
}
