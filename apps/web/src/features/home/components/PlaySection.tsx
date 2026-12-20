import { type User, googleLoginUrl } from '@/shared/api';
import { LinkButton, Panel } from '@/shared/ui';
import { useText } from '../messages';
import { CreateTable } from './CreateTable';
import { JoinTable } from './JoinTable';
import { Section } from './Section';
import s from './PlaySection.module.css';

/** The two ways to get to a table: join with a code, or create one (Google sign-in required). */
export function PlaySection({ user }: { user: User | null }) {
  const t = useText();
  return (
    <Section id="play" eyebrow={t('play.eyebrow')} title={t('play.title')}>
      <div className={s.cols}>
        <JoinTable />
        <Panel>
          <h2>{t('play.create.title')}</h2>
          {user?.kind === 'google' ? (
            <CreateTable />
          ) : (
            <>
              <p className="u-muted">{t('play.create.needsGoogle')}</p>
              <LinkButton variant="gold" href={googleLoginUrl('/')}>
                {t('play.create.signIn')}
              </LinkButton>
            </>
          )}
        </Panel>
      </div>
    </Section>
  );
}
