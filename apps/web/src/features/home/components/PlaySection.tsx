import { type User, googleLoginUrl } from '@/shared/api';
import { LinkButton, Panel } from '@/shared/ui';
import { CreateTable } from './CreateTable';
import { JoinTable } from './JoinTable';
import { Section } from './Section';
import s from './PlaySection.module.css';

/** The two ways to get to a table: join with a code, or create one (Google sign-in required). */
export function PlaySection({ user }: { user: User | null }) {
  return (
    <Section id="play" eyebrow="Play" title="Take a seat.">
      <div className={s.cols}>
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
      </div>
    </Section>
  );
}
