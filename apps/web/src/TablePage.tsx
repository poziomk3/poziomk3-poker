import { useEffect, useState } from 'react';
import type { Action } from '@poker/engine';
import type { SeatView } from '@poker/table';
import { type User, googleLoginUrl, guestLogin, tableExists } from './api';
import { Controls } from './Controls';
import { Felt } from './Felt';
import { History } from './History';
import { HostPanel } from './HostPanel';
import { ReviewPanel, reviewEnabled, setReviewEnabled, useReview } from './ReviewPanel';
import { navigate } from './nav';
import { isMuted, setMuted, sounds, unlockAudio } from './sound';
import { useGameSounds, useTurnTicks } from './useGameSounds';
import { useNow, useTable } from './useTable';

export function TablePage({ id, user, onUser }: { id: string; user: User | null; onUser: (u: User) => void }) {
  const [exists, setExists] = useState<boolean | null>(null);
  useEffect(() => {
    tableExists(id).then(setExists, () => setExists(false));
  }, [id]);

  if (exists === null) return <div className="center muted">Loading…</div>;
  if (!exists)
    return (
      <div className="center">
        <p>Table {id} does not exist (or has expired).</p>
        <button className="btn check" onClick={() => navigate('/')}>Back</button>
      </div>
    );
  if (!user) return <Identify id={id} onUser={onUser} />;
  return <LiveTable id={id} user={user} />;
}

function Identify({ id, onUser }: { id: string; onUser: (u: User) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <main className="page narrow">
      <section className="panel">
        <h2>Join table <span className="code">{id}</span></h2>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            guestLogin(name).then(onUser, (err: Error) => setError(err.message));
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your nickname" maxLength={20} autoFocus />
          <button className="btn call" disabled={!name.trim()}>Play as guest</button>
        </form>
        {error && <p className="error">{error}</p>}
        <p className="muted">or</p>
        <a className="btn gold" href={googleLoginUrl(`/t/${id}`)}>Sign in with Google</a>
      </section>
    </main>
  );
}

function LiveTable({ id, user }: { id: string; user: User }) {
  const { view, error, connected, send, history, review } = useTable(id, true);
  const [reviewOn, setReviewOn] = useState(reviewEnabled());
  const rv = useReview(view, connected, send, review, reviewOn);
  const [showHistory, setShowHistory] = useState(false);
  const [showHost, setShowHost] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [copied, setCopied] = useState(false);
  const now = useNow(!!view?.deadline);
  useGameSounds(view);
  useTurnTicks(view, now);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const handNumber = view?.handNumber;
  const hasResult = !!view?.result;
  useEffect(() => {
    if (showHistory && connected) send({ t: 'history' });
  }, [showHistory, connected, handNumber, hasResult, send]);

  if (!view) return <div className="center muted">{connected ? 'Loading table…' : 'Connecting…'}</div>;

  const act = (action: Action) => send({ t: 'action', action });
  const link = `${location.origin}/t/${id}`;
  const { blinds, turnSeconds, startingStack } = view.settings;

  return (
    <main className="table-page">
      <div className="table-head">
        <span className="code">{id}</span>
        <span className="meta">Blinds {blinds.small}/{blinds.big} · {turnSeconds}s · {startingStack.toLocaleString()} chips</span>
        <span className="spacer" />
        {!connected && <span className="error">Reconnecting…</span>}
        <button
          className="icon"
          title={muted ? 'Unmute' : 'Mute'}
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
            if (muted) sounds.chips();
          }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        {view.hostId === user.id && (
          <button className="link" onClick={() => (setShowHost(!showHost), setShowHistory(false))}>
            Host controls
          </button>
        )}
        <button className="link" onClick={() => (setShowHistory(!showHistory), setShowHost(false))}>
          History
        </button>
        <button
          className="link"
          title="Private post-hand review: your decisions checked against pot odds"
          onClick={() => {
            if (!reviewOn) {
              setReviewEnabled(true);
              setReviewOn(true);
            } else if (rv.result) rv.setOpen(!rv.open);
            else {
              setReviewEnabled(false);
              setReviewOn(false);
            }
          }}
        >
          {!reviewOn ? 'Review: off' : rv.pending ? 'Review…' : 'Review'}
        </button>
        <button
          className="link"
          onClick={() => {
            void navigator.clipboard?.writeText(link);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? 'Copied!' : 'Copy invite link'}
        </button>
        {view.you !== null && (
          <button className="link" onClick={() => (send({ t: 'leave' }), navigate('/'))}>
            Leave table
          </button>
        )}
      </div>

      <div className="table-body">
      {view.phase === 'lobby' ? (
        <Lobby view={view} user={user} send={send} link={link} />
      ) : (
        <>
          <Felt view={view} onSit={(seat) => send({ t: 'join', name: user.name, seat })} />
          <Controls view={view} onAction={act} onRebuy={() => send({ t: 'rebuy' })} onShow={(cards) => send({ t: 'show', cards })} />
        </>
      )}
      {showHost && view.hostId === user.id && <HostPanel view={view} send={send} onClose={() => setShowHost(false)} />}
      {showHistory && <History hands={history} onClose={() => setShowHistory(false)} />}
      {reviewOn && rv.open && rv.result && !showHistory && !showHost && (
        <ReviewPanel
          number={rv.result.number}
          review={rv.result.review}
          onClose={() => rv.setOpen(false)}
          onDisable={() => {
            setReviewEnabled(false);
            setReviewOn(false);
          }}
        />
      )}
      </div>
      {error && <div className="toast">{error}</div>}
    </main>
  );
}

type Send = ReturnType<typeof useTable>['send'];

function Lobby({ view, user, send, link }: { view: ReturnType<typeof useTable>['view'] & object; user: User; send: Send; link: string }) {
  const players = view.seats.filter((s): s is SeatView => !!s);
  const isHost = view.hostId === user.id;
  return (
    <section className="panel lobby">
      <h2>Waiting for players</h2>
      <p className="muted">Share this link, friends can join as guests:</p>
      <input className="share" readOnly value={link} onFocus={(e) => e.target.select()} />
      <ul className="players">
        {players.map((p) => (
          <li key={p.index}>
            <span className="avatar-sm" style={{ background: `hsl(${[...p.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0)} 55% 42%)` }}>
              {p.name.slice(0, 1).toUpperCase()}
            </span>
            {p.name}
            {p.playerId === view.hostId && <small className="tag">host</small>}
            {!p.connected && <small className="muted"> offline</small>}
          </li>
        ))}
      </ul>
      {view.you === null && <button className="btn call" onClick={() => send({ t: 'join', name: user.name })}>Take a seat</button>}
      {isHost ? (
        <button className="btn raise" disabled={players.length < 2} onClick={() => send({ t: 'start' })}>
          {players.length < 2 ? 'Waiting for a second player…' : 'Start game'}
        </button>
      ) : (
        <p className="muted">Waiting for the host to start the game.</p>
      )}
    </section>
  );
}
