import { useEffect, useRef, useState } from 'react';
import type { ReviewData, TableView } from '@poker/table';
import { type DecisionReview, type HandReview, type Verdict, reviewHand } from '@poker/review';
import { CardText } from './PlayingCard';
import type { useTable } from './useTable';

const KEY = 'poker.review';
export const reviewEnabled = () => localStorage.getItem(KEY) !== 'off';
export const setReviewEnabled = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

type Send = ReturnType<typeof useTable>['send'];

/**
 * Asks the server for this player's review data once their hand is over, then computes the review
 * here in the browser (the Worker's free CPU budget is tiny, and the data is already filtered
 * server-side to what this player may know).
 */
export function useReview(view: TableView | null, connected: boolean, send: Send, data: ReviewData | null, enabled: boolean) {
  const [result, setResult] = useState<{ number: number; review: HandReview } | null>(null);
  const [open, setOpen] = useState(false);
  const requested = useRef<number | null>(null);

  const handNumber = view?.handNumber ?? 0;
  const ready = !!view?.reviewReady;

  useEffect(() => {
    if (!enabled || !connected || !ready) return;
    if (requested.current === handNumber) return;
    requested.current = handNumber;
    send({ t: 'review' });
  }, [enabled, connected, ready, handNumber, send]);

  useEffect(() => {
    if (!enabled || !data || result?.number === data.number) return;
    const t = window.setTimeout(() => {
      try {
        setResult({ number: data.number, review: reviewHand({ events: data.events, heroSeat: data.heroSeat, names: data.names }, { seed: data.number }) });
        setOpen(true);
      } catch {
        /* an incomplete log (e.g. joined mid-hand) just has no review */
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [data, enabled, result?.number]);

  useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);

  // A new hand needs the action buttons: tuck the old review away (the header link reopens it).
  useEffect(() => {
    setOpen(false);
  }, [handNumber]);

  return { result, open, setOpen, pending: enabled && ready && (!result || result.number !== handNumber) };
}

const VERDICT_LABEL: Record<Verdict, string> = { good: 'Good', close: 'Close call', mistake: 'Mistake', info: 'Note' };
const pct = (x: number) => `${Math.round(x * 100)}%`;

function actionText(d: DecisionReview): string {
  const a = d.action;
  const allIn = a.allIn ? ' (all-in)' : '';
  if (a.type === 'fold') return 'You folded';
  if (a.type === 'check') return 'You checked';
  if (a.type === 'call') return `You called ${a.amount}${allIn}`;
  return `You ${d.toCall > 0 ? 'raised' : 'bet'} to ${a.to}${allIn}`;
}

function EquityBar({ equity, required }: { equity: number; required: number | null }) {
  return (
    <div className="eqbar" title={`Your equity ${pct(equity)}${required !== null ? `, needed ${pct(required)}` : ''}`}>
      <div className="fill" style={{ width: `${equity * 100}%` }} />
      {required !== null && <div className="need" style={{ left: `${required * 100}%` }} />}
      <span>{pct(equity)}</span>
    </div>
  );
}

function Decision({ d }: { d: DecisionReview }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`decision v-${d.verdict}`}>
      <div className="row">
        <span className="street">{d.street}</span>
        <span className="pos">{d.position}</span>
        <span className={`pill ${d.verdict}`}>{VERDICT_LABEL[d.verdict]}</span>
      </div>
      <div className="whatrow">
        <span className="act">{actionText(d)}</span>
        {d.board.length > 0 && (
          <span className="cards">
            {d.board.map((c) => (
              <CardText key={c} card={c} />
            ))}
          </span>
        )}
      </div>
      <h5>{d.headline}</h5>
      {d.equity !== null && <EquityBar equity={d.equity} required={d.requiredEquity} />}
      {d.stats.length > 0 && (
        <dl className="stats">
          {d.stats.map((st) => (
            <div key={st.label} className={`stat ${st.tone ?? ''}`}>
              <dt>{st.label}</dt>
              <dd>{st.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="takeaway">{d.takeaway}</p>
      <button className="link" onClick={() => setOpen(!open)}>
        {open ? 'Hide' : 'Show'} how this was estimated
      </button>
      {open && (
        <div className="how">
          {d.assumptions.length > 0 && (
            <>
              <h6>Assumed opponent ranges</h6>
              <ul>
                {d.assumptions.map((a) => (
                  <li key={a.name}>{a.text}</li>
                ))}
              </ul>
            </>
          )}
          {d.notes.length > 0 && (
            <>
              <h6>Notes</h6>
              <ul>
                {d.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export function ReviewPanel({ number, review, onClose, onDisable }: { number: number; review: HandReview; onClose: () => void; onDisable: () => void }) {
  const { summary, decisions, showdown } = review;
  return (
    <aside className="history review">
      <header>
        <b>Hand #{number} review</b>
        <span>
          <button className="link" onClick={onDisable}>Turn off</button>
          <button className="link" onClick={onClose}>Close</button>
        </span>
      </header>
      <div className="rv-top">
        <span className="cards big">
          {review.hole.map((c) => (
            <CardText key={c} card={c} />
          ))}
        </span>
        <span className="sum">
          {summary.good > 0 && <span className="pill good">{summary.good} good</span>}
          {summary.close > 0 && <span className="pill close">{summary.close} close</span>}
          {summary.mistake > 0 && <span className="pill mistake">{summary.mistake} mistake{summary.mistake > 1 ? 's' : ''}</span>}
        </span>
      </div>
      <p className="note">
        <b>Math check</b>, not solver output · uses only what you knew in this hand
      </p>
      {decisions.length === 0 && <p className="muted pad">You made no decisions in this hand.</p>}
      {decisions.map((d, i) => (
        <Decision key={i} d={d} />
      ))}
      {showdown && (
        <section className="decision showdown">
          <div className="row">
            <span className="street">Showdown</span>
          </div>
          {showdown.opponents.map((o) => (
            <div key={o.name} className="opp">
              <b>{o.name}</b>
              <span className="cards">
                {o.cards.map((c) => (
                  <CardText key={c} card={c} />
                ))}
              </span>
              <span className="small">
                {o.handName} · {o.startingHand}, a top {o.topPercent}% hand
              </span>
            </div>
          ))}
          <div className="small">Your equity against what they actually held:</div>
          {showdown.equityByStreet.map((e) => (
            <div key={e.street} className="eqrow">
              <span className="street">{e.street}</span>
              <EquityBar equity={e.equity} required={null} />
            </div>
          ))}
        </section>
      )}
    </aside>
  );
}
