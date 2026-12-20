import { useState } from 'react';
import { type User, googleLoginUrl, guestLogin } from '@/shared/api';
import { Button, InputRow, LinkButton, Page, Panel } from '@/shared/ui';

/** Shown to someone with a table link but no session: pick a guest nickname or sign in with Google. */
export function Identify({ id, onUser }: { id: string; onUser: (u: User) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <Page narrow as="main">
      <Panel>
        <h2>
          Join table <span className="u-code">{id}</span>
        </h2>
        <InputRow
          onSubmit={(e) => {
            e.preventDefault();
            guestLogin(name).then(onUser, (err: Error) => setError(err.message));
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your nickname"
            maxLength={20}
            autoFocus
          />
          <Button variant="call" disabled={!name.trim()}>
            Play as guest
          </Button>
        </InputRow>
        {error && <p className="u-error">{error}</p>}
        <p className="u-muted">or</p>
        <LinkButton variant="gold" href={googleLoginUrl(`/t/${id}`)}>
          Sign in with Google
        </LinkButton>
      </Panel>
    </Page>
  );
}
