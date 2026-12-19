import { useState } from 'react';
import type { TableSettings } from '@poker/table';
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
  const [s, setS] = useState({
    maxSeats: 6, startingStack: 200, small: 1, big: 2, turnSeconds: 30,
    rebuyMode: 'limited' as 'off' | 'limited' | 'unlimited', rebuyMax: 2,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const num = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const settings: TableSettings = {
      maxSeats: s.maxSeats,
      startingStack: s.startingStack,
      blinds: { small: s.small, big: s.big },
      turnSeconds: s.turnSeconds,
      rebuys: s.rebuyMode === 'limited' ? { mode: 'limited', max: s.rebuyMax } : { mode: s.rebuyMode },
    };
    try {
      navigate(`/t/${await createTable(settings)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <label>Seats<input type="number" min={2} max={9} value={s.maxSeats} onChange={num('maxSeats')} /></label>
      <label>Starting stack (chips)<input type="number" min={1} value={s.startingStack} onChange={num('startingStack')} /></label>
      <label>Small blind<input type="number" min={1} value={s.small} onChange={num('small')} /></label>
      <label>Big blind<input type="number" min={1} value={s.big} onChange={num('big')} /></label>
      <label>Time to act (seconds)<input type="number" min={5} max={600} value={s.turnSeconds} onChange={num('turnSeconds')} /></label>
      <label>
        Refills
        <select value={s.rebuyMode} onChange={(e) => setS({ ...s, rebuyMode: e.target.value as typeof s.rebuyMode })}>
          <option value="off">Not allowed</option>
          <option value="limited">Limited</option>
          <option value="unlimited">Unlimited</option>
        </select>
      </label>
      {s.rebuyMode === 'limited' && (
        <label>Max refills per player<input type="number" min={1} value={s.rebuyMax} onChange={num('rebuyMax')} /></label>
      )}
      {error && <p className="error">{error}</p>}
      <button className="btn raise" disabled={busy}>{busy ? 'Creating…' : 'Create table'}</button>
    </form>
  );
}
