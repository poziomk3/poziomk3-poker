import { useEffect, useState } from 'react';
import type { Action } from '@poker/engine';
import type { SeatView, TableView } from '@poker/table';
import { type User, googleLoginUrl, guestLogin, tableExists } from './api';
import { PlayingCard } from './PlayingCard';
import { navigate } from './nav';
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
        <button onClick={() => navigate('/')}>Back</button>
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
        <h2>Join table {id}</h2>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            guestLogin(name).then(onUser, (err: Error) => setError(err.message));
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your nickname" maxLength={20} autoFocus />
          <button disabled={!name.trim()}>Continue as guest</button>
        </form>
        {error && <p className="error">{error}</p>}
        <p className="muted">or</p>
        <a className="button" href={googleLoginUrl(`/t/${id}`)}>
          Sign in with Google
        </a>
      </section>
    </main>
  );
}

function LiveTable({ id, user }: { id: string; user: User }) {
  const { view, error, connected, send } = useTable(id, true);
  const link = `${location.origin}/t/${id}`;

  if (!view) return <div className="center muted">{connected ? 'Loading table…' : 'Connecting…'}</div>;

  return (
    <main className="table-page">
      <div className="table-head">
        <span>
          Table <b>{id}</b> · blinds {view.settings.blinds.small}/{view.settings.blinds.big} · {view.settings.turnSeconds}s · stack {view.settings.startingStack}
        </span>
        <span className="spacer" />
        {!connected && <span className="error">Reconnecting…</span>}
        <button className="link" onClick={() => navigator.clipboard?.writeText(link)}>
          Copy invite link
        </button>
        {view.you !== null && (
          <button className="link" onClick={() => (send({ t: 'leave' }), navigate('/'))}>
            Leave
          </button>
        )}
      </div>

      {view.phase === 'lobby' ? (
        <Lobby view={view} user={user} send={send} />
      ) : (
        <Felt view={view} user={user} send={send} />
      )}
      {error && <div className="toast">{error}</div>}
    </main>
  );
}

type Send = ReturnType<typeof useTable>['send'];

function Lobby({ view, user, send }: { view: TableView; user: User; send: Send }) {
  const players = view.seats.filter((s): s is SeatView => !!s);
  const isHost = view.hostId === user.id;
  return (
    <section className="panel narrow">
      <h2>Waiting for players</h2>
      <ul className="players">
        {players.map((p) => (
          <li key={p.index}>
            {p.name} {p.playerId === view.hostId && <small>(host)</small>} {!p.connected && <small className="muted">offline</small>}
          </li>
        ))}
      </ul>
      {view.you === null && <button onClick={() => send({ t: 'join', name: user.name })}>Take a seat</button>}
      {isHost ? (
        <button disabled={players.length < 2} onClick={() => send({ t: 'start' })}>
          {players.length < 2 ? 'Need at least 2 players' : 'Start game'}
        </button>
      ) : (
        <p className="muted">Waiting for the host to start the game.</p>
      )}
      <p className="muted">Share the invite link above. Everyone starts with {view.settings.startingStack} chips.</p>
    </section>
  );
}

function Felt({ view, user, send }: { view: TableView; user: User; send: Send }) {
  const n = view.seats.length;
  const anchor = view.you ?? 0;
  const now = useNow(view.deadline !== null);
  const secondsLeft = view.deadline ? Math.max(0, Math.ceil((view.deadline - now) / 1000)) : null;

  return (
    <>
      <div className="felt">
        <div className="center-board">
          <div className="pot">Pot: {view.pot}</div>
          <div className="board">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i}>{view.board[i] ? <PlayingCard card={view.board[i]!} /> : <span className="card empty" />}</span>
            ))}
          </div>
          {view.result && view.phase !== 'hand' && (
            <div className="result">
              {view.result.payouts.map((p) => `${view.seats[p.seat]?.name ?? 'Player'} wins ${p.amount}`).join(' · ')}
              {view.result.showdown ? ' (showdown)' : ''}
            </div>
          )}
        </div>
        {view.seats.map((seat, i) => {
          const angle = Math.PI / 2 + (2 * Math.PI * ((i - anchor + n) % n)) / n;
          const style = { left: `${50 + 44 * Math.cos(angle)}%`, top: `${50 + 40 * Math.sin(angle)}%` };
          return (
            <div key={i} className="seat-slot" style={style}>
              {seat ? (
                <SeatBox seat={seat} active={view.toAct === i} mine={view.you === i} secondsLeft={view.toAct === i ? secondsLeft : null} />
              ) : view.you === null ? (
                <button className="sit" onClick={() => send({ t: 'join', name: user.name, seat: i })}>
                  Sit
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      <Controls view={view} send={send} />
    </>
  );
}

function SeatBox({ seat, active, mine, secondsLeft }: { seat: SeatView; active: boolean; mine: boolean; secondsLeft: number | null }) {
  return (
    <div className={`seat${active ? ' active' : ''}${seat.folded ? ' folded' : ''}${mine ? ' mine' : ''}`}>
      <div className="cards">
        {seat.cards ? (
          <>
            <PlayingCard card={seat.cards[0]} small />
            <PlayingCard card={seat.cards[1]} small />
          </>
        ) : seat.hasCards ? (
          <>
            <PlayingCard card={null} small />
            <PlayingCard card={null} small />
          </>
        ) : null}
      </div>
      <div className="name">
        {seat.isButton && <span className="dealer">D</span>}
        {seat.name}
        {!seat.connected && ' ⚠'}
      </div>
      <div className="stack">{seat.allIn ? 'All-in · ' : ''}{seat.stack}</div>
      {seat.bet > 0 && <div className="bet">bet {seat.bet}</div>}
      {secondsLeft !== null && <div className="timer">{secondsLeft}s</div>}
    </div>
  );
}

function Controls({ view, send }: { view: TableView; send: Send }) {
  const me = view.you !== null ? view.seats[view.you] : null;
  const legal = view.legal;
  const [raiseTo, setRaiseTo] = useState(0);

  useEffect(() => {
    if (legal?.canRaise) setRaiseTo((r) => Math.min(Math.max(r, legal.minRaiseTo), legal.maxRaiseTo));
  }, [legal?.minRaiseTo, legal?.maxRaiseTo, legal?.canRaise]);

  const rebuys = view.settings.rebuys;
  // Refills are only allowed while the player is not in a running hand.
  const showRebuy = !!me && rebuys.mode !== 'off' && me.stack < view.settings.startingStack && (!me.inHand || view.phase !== 'hand');

  const act = (a: Action) => send({ t: 'action', action: a });

  if (!legal) {
    return (
      <div className="controls">
        {showRebuy && <button onClick={() => send({ t: 'rebuy' })}>Refill to {view.settings.startingStack}</button>}
        {me === null && <span className="muted">You are spectating.</span>}
        {me && !showRebuy && <span className="muted">{view.phase === 'hand' ? 'Waiting for other players…' : 'Next hand starting soon…'}</span>}
      </div>
    );
  }

  const maxBet = Math.max(0, ...view.seats.map((s) => s?.bet ?? 0));
  const myBet = me?.bet ?? 0;
  const potSized = (frac: number) => {
    const base = Math.max(maxBet, myBet);
    const to = Math.round(base + frac * (view.pot + legal.callAmount));
    return Math.min(Math.max(to, legal.minRaiseTo), legal.maxRaiseTo);
  };

  return (
    <div className="controls">
      <button className="danger" onClick={() => act({ type: 'fold' })}>Fold</button>
      {legal.canCheck ? (
        <button onClick={() => act({ type: 'check' })}>Check</button>
      ) : (
        <button onClick={() => act({ type: 'call' })}>Call {legal.callAmount}</button>
      )}
      {legal.canRaise && (
        <div className="raise">
          <div className="presets">
            <button className="small" onClick={() => setRaiseTo(potSized(0.5))}>½ pot</button>
            <button className="small" onClick={() => setRaiseTo(potSized(0.75))}>¾ pot</button>
            <button className="small" onClick={() => setRaiseTo(potSized(1))}>Pot</button>
            <button className="small" onClick={() => setRaiseTo(legal.maxRaiseTo)}>All-in</button>
          </div>
          <input type="range" min={legal.minRaiseTo} max={legal.maxRaiseTo} value={raiseTo} onChange={(e) => setRaiseTo(Number(e.target.value))} />
          <input type="number" min={legal.minRaiseTo} max={legal.maxRaiseTo} value={raiseTo} onChange={(e) => setRaiseTo(Number(e.target.value))} />
          <button className="primary" onClick={() => act({ type: 'raise', to: raiseTo })}>
            {raiseTo >= legal.maxRaiseTo ? 'All-in' : maxBet > 0 ? 'Raise to' : 'Bet'} {raiseTo}
          </button>
        </div>
      )}
    </div>
  );
}
