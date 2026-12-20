import { type User, googleLoginUrl } from '@/shared/api';
import { Avatar, LinkButton, Panel, Tag } from '@/shared/ui';
import { useAccount } from '../hooks/useAccount';
import { useText } from '../messages';
import { AvatarChooser } from './AvatarChooser';
import { NameForm } from './NameForm';
import s from './Account.module.css';

interface Props {
  user: User;
  onUser: (user: User) => void;
}

/** The signed-in account page: who you are at the table, and how to change it. */
export function AccountView({ user, onUser }: Props) {
  const t = useText();
  const { loaded, busy, notice, rename, choose, upload, removeUpload } = useAccount(user, onUser);
  const guest = user.kind === 'guest';
  return (
    <main className={s.page}>
      <h1 className={s.title}>{t('page.title')}</h1>
      <Panel className={s.card}>
        <div className={s.who}>
          <div className={s.preview}>
            <Avatar name={user.name} playerId={user.id} version={user.avatarVersion} size="lg" />
          </div>
          <div>
            <p className={s.name}>{user.name}</p>
            <Tag>{guest ? t('tag.guest') : t('tag.google')}</Tag>
          </div>
        </div>

        {loaded.status === 'loading' && <p className="u-muted">{t('loading')}</p>}
        {loaded.status === 'failed' && <p className="u-error">{loaded.message}</p>}
        {loaded.status === 'ready' && (
          <>
            <NameForm name={user.name} busy={busy} onSave={rename} />
            {loaded.profile && (
              <AvatarChooser
                profile={loaded.profile}
                busy={busy}
                onChoose={choose}
                onUpload={upload}
                onRemove={removeUpload}
              />
            )}
            {guest && (
              <div className={s.note}>
                <p>{t('guest.note')}</p>
                <LinkButton variant="gold" href={googleLoginUrl('/account')}>
                  {t('signIn')}
                </LinkButton>
              </div>
            )}
            {!guest && !loaded.enabled && <p className={s.note}>{t('notEnabled')}</p>}
          </>
        )}
        {notice && (
          <p role="status" className={notice.kind === 'error' ? 'u-error' : s.ok}>
            {notice.text}
          </p>
        )}
      </Panel>
    </main>
  );
}
