import { useState } from 'react';
import { type User, googleLoginUrl, guestLogin, useErrorText } from '@/shared/api';
import { Button, InputRow, LinkButton, Page, Panel } from '@/shared/ui';
import { useText } from '../messages';

/** Shown to someone with a table link but no session: pick a guest nickname or sign in with Google. */
export function Identify({ id, onUser }: { id: string; onUser: (u: User) => void }) {
  const t = useText();
  const errorText = useErrorText();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <Page narrow as="main">
      <Panel>
        <h2>
          {t('identify.title')} <span className="u-code">{id}</span>
        </h2>
        <InputRow
          onSubmit={(e) => {
            e.preventDefault();
            guestLogin(name).then(onUser, (err: unknown) => setError(errorText(err)));
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('identify.nickname')}
            maxLength={20}
            autoFocus
          />
          <Button variant="call" disabled={!name.trim()}>
            {t('identify.guest')}
          </Button>
        </InputRow>
        {error && <p className="u-error">{error}</p>}
        <p className="u-muted">{t('identify.or')}</p>
        <LinkButton variant="gold" href={googleLoginUrl(`/t/${id}`)}>
          {t('identify.google')}
        </LinkButton>
      </Panel>
    </Page>
  );
}
