import { DEFAULT_FORM, SettingsFields, type SettingsForm, toSettings } from './SettingsFields';
import { useState } from 'react';
import { type User, createTable, googleLoginUrl } from './api';
import { navigate } from './nav';

export function Home({ user }: { user: User | null }) {
  const [code, setCode] = useState('');
  return (
    <main className="home">
      <div className="hero">
        <div className="hero-cards">
          <span className="card lg face">A<b className="s">♠</b></span>
          <span className="card lg face red">K<b className="s">♥</b></span>
        </div>
        <h1>Poker night, no setup.</h1>
        <p className="muted">Create a private No-Limit Hold'em table in seconds and send friends a link. Guests welcome.</p>
      </div>
      <div className="page">
      <section className="panel">
        <h2>Join a table</h2>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim().length === 6) navigate(`/t/${code.trim().toUpperCase()}`);
          }}
        >
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Table code, e.g. 9NKK3P" maxLength={6} />
          <button className="btn call" disabled={code.trim().length !== 6}>Join</button>
        </form>
        <p className="muted">No account needed. You can join as a guest.</p>
      </section>
      <section className="panel">
        <h2>Create a table</h2>
        {user?.kind === 'google' ? (
          <CreateTable />
        ) : (
          <>
            <p className="muted">Creating a table requires signing in with Google.</p>
            <a className="btn gold" href={googleLoginUrl('/')}>
              Sign in with Google
            </a>
          </>
        )}
      </section>
      </div>
    </main>
  );
}

function CreateTable() {
  const [s, setS] = useState<SettingsForm>(DEFAULT_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      navigate(`/t/${await createTable(toSettings(s))}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <SettingsFields value={s} onChange={setS} />
      {error && <p className="error">{error}</p>}
      <button className="btn raise" disabled={busy}>{busy ? 'Creating…' : 'Create table'}</button>
    </form>
  );
}
