import type { User } from '@/shared/api';
import { googleLoginUrl } from '@/shared/api';
import { Link } from '@/shared/router';
import { Avatar, Button, LinkButton } from '@/shared/ui';
import { useText } from './messages';
import s from './TopBar.module.css';

interface Props {
  user: User | null;
  /** Where Google sends you back to after signing in. */
  returnTo: string;
  /** How many tables you can go back to. The link to them shows only when there is at least one. */
  tableCount: number;
  onSignOut: () => void;
}

/** The bar along the top of every page: the logo, the way to your account, and signing in or out. */
export function TopBar({ user, returnTo, tableCount, onSignOut }: Props) {
  const t = useText();
  return (
    <header className={s.topbar}>
      <Link href="/" className={s.brand} aria-label={t('nav.home')}>
        <img src="/brand/p3poker-logo.svg" alt="p3poker" width={116} height={32} />
      </Link>
      <nav className={s.nav} aria-label={t('nav.main')}>
        <Link href="/" className={s.link}>
          {t('nav.play')}
        </Link>
        {tableCount > 0 && (
          <Link href="/#your-tables" className={s.link}>
            {t('nav.yourTables')} <span className={s.count}>{tableCount}</span>
          </Link>
        )}
        <Link href="/#trainer" className={s.link}>
          {t('nav.trainer')} <span className={s.soon}>{t('nav.soon')}</span>
        </Link>
      </nav>
      <span className="u-spacer" />
      {user ? (
        <div className={s.who}>
          <Link href="/account" className={s.account} aria-label={t('nav.account')}>
            <Avatar name={user.name} playerId={user.id} version={user.avatarVersion} size="sm" />
            <span className={s.name}>{user.name}</span>
            <small className={s.kind}>{user.kind === 'google' ? t('nav.google') : t('nav.guest')}</small>
          </Link>
          <Button variant="link" onClick={onSignOut}>
            {t('nav.signOut')}
          </Button>
        </div>
      ) : (
        <LinkButton variant="gold" small href={googleLoginUrl(returnTo)}>
          {t('nav.signIn')}
        </LinkButton>
      )}
    </header>
  );
}
