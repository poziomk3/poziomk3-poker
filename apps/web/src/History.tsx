import type { HandRecordView, HistoryAction } from '@poker/table';
import { CardText } from './PlayingCard';

const STREETS = ['preflop', 'flop', 'turn', 'river'] as const;

function verb(a: HistoryAction, facing: number): string {
  const base = a.action === 'fold' ? 'folds' : a.action === 'check' ? 'checks' : a.action === 'call' ? `calls ${a.amount}` : facing === 0 ? `bets ${a.to}` : `raises to ${a.to}`;
  return a.allIn && a.action !== 'fold' ? `${base} (all-in)` : base;
}

export function History({ hands, onClose }: { hands: HandRecordView[]; onClose: () => void }) {
  return (
    <aside className="history">
      <header>
        <b>Hand history</b>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      {hands.length === 0 && <p className="muted pad">No finished hands yet.</p>}
      {hands.map((h) => (
        <section className="hand" key={h.number}>
          <h4>
            Hand #{h.number}
            <span className="res">
              {h.results.map((r) => `${r.player} wins ${r.amount.toLocaleString()}${r.handName ? ` (${r.handName})` : ''}`).join(' · ')}
            </span>
          </h4>
          <ul className="plist">
            {h.players.map((p) => (
              <li key={p.name} className={p.you ? 'you' : ''}>
                {p.name} <small>({p.stack.toLocaleString()})</small>
                {p.cards && (
                  <span className="cards">
                    {p.cards.map((c, i) => (c ? <CardText key={i} card={c} /> : <span key={i} className="tc hidden">?</span>))}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="blinds">{h.blindsPosted.map((b) => `${b.player} posts ${b.kind === 'small' ? 'SB' : 'BB'} ${b.amount}`).join(' · ')}</p>
          {STREETS.map((street, si) => {
            const acts = h.actions.filter((a) => a.street === street);
            const board = si === 0 ? [] : si === 1 ? h.board.slice(0, 3) : h.board.slice(si + 1, si + 2);
            if (acts.length === 0 && board.length === 0) return null;
            let facing = si === 0 ? h.blinds.big : 0; // preflop the big blind is already a bet
            return (
              <div className="street" key={street}>
                <span className="label">{street}</span>
                {board.length > 0 && <span className="cards">{board.map((c) => <CardText key={c} card={c} />)}</span>}
                <ul>
                  {acts.map((a, i) => {
                    const text = verb(a, facing);
                    if (a.action === 'raise') facing = a.to;
                    return (
                      <li key={i}>
                        <b>{a.player}</b> {text}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>
      ))}
    </aside>
  );
}
