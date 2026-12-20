import { googleLoginUrl } from '@/shared/api';
import { LinkButton, Panel } from '@/shared/ui';
import { useText } from '../messages';
import s from './Account.module.css';

/** What /account shows to someone who is not signed in. */
export function SignedOut() {
  const t = useText();
  return (
    <main className={s.page}>
      <Panel>
        <h1 className={s.title}>{t('page.title')}</h1>
        <p className="u-muted">{t('signedOut.text')}</p>
        <LinkButton variant="gold" href={googleLoginUrl('/account')}>
          {t('signIn')}
        </LinkButton>
      </Panel>
    </main>
  );
}
