import { type User, googleLoginUrl } from '@/shared/api';
import { LinkButton, Page, Panel, PlayingCard } from '@/shared/ui';
import { CreateTable } from './CreateTable';
import { JoinTable } from './JoinTable';
import s from './Home.module.css';

/** The landing page: join with a code, or create a table (Google sign-in required). */
export function Home({ user }: { user: User | null }) {
  return (
    <main className={s.home}>
      <div className={s.hero}>
        <div className={s.heroCards}>
          <span className={s.heroCard}>
            <PlayingCard card="As" size="lg" />
          </span>
          <span className={s.heroCard}>
            <PlayingCard card="Kh" size="lg" />
          </span>
        </div>
        <h1>Poker night, no setup.</h1>
        <p className="u-muted">
          Create a private No-Limit Hold'em table in seconds and send friends a link. Guests welcome.
        </p>
      </div>
      <Page>
        <JoinTable />
        <Panel>
          <h2>Create a table</h2>
          {user?.kind === 'google' ? (
            <CreateTable />
          ) : (
            <>
              <p className="u-muted">Creating a table requires signing in with Google.</p>
              <LinkButton variant="gold" href={googleLoginUrl('/')}>
                Sign in with Google
              </LinkButton>
            </>
          )}
        </Panel>
      </Page>
    </main>
  );
}
