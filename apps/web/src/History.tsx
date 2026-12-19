import type { HandRecordView, HistoryAction } from '@poker/table';
import { PlayingCard } from './PlayingCard';
import { avatarColor } from './layout';

const STREETS = ['preflop', 'flop', 'turn', 'river'] as const;

function boardFor(board: HandRecordView['board'], street: (typeof STREETS)[number]) {
  return street === 'preflop' ? [] : street === 'flop' ? board.slice(0, 3) : street === 'turn' ? board.slice(3, 4) : board.slice(4, 5);
}

function Act({ a, facing }: { a: HistoryAction; facing: number }) {
  const kind = a.action === 'raise' ? (facing === 0 ? 'bet' : 'raise') : a.action;
  const text =
    kind === 'fold' ? 'folds' : kind === 'check' ? 'checks' : kind === 'call' ? `calls ${a.amount.toLocaleString()}` : kind === 'bet' ? `bets ${a.to.toLocaleString()}` : `raises to ${a.to.toLocaleString()}`;
  return (
    <li className={`act ${kind}${a.allIn && kind !== 'fold' ? ' allin' : ''}`}>
      <b>{a.player}</b> {text}
      {a.allIn && kind !== 'fold' && <em>all-in</em>}
    </li>
  );
}

function Hand({ h, open }: { h: HandRecordView; open: boolean }) {
  const winners = new Set(h.results.map((r) => r.player));
  return (
    <details className="hcard" open={open}>
      <summary>
        <span className="num">#{h.number}</span>
        <span className="win">
          {h.results.map((r) => (
            <span key={r.player}>
              <span className="trophy">★</span> <b>{r.player}</b> +{r.amount.toLocaleString()}
              {r.handName && <small>{r.handName}</small>}
            </span>
          ))}
        </span>
        <span className="bl">{h.blinds.small}/{h.blinds.big}</span>
      </summary>

      <div className="hbody">
        {h.board.length > 0 && (
          <div className="hboard">
            {h.board.map((c) => (
              <PlayingCard key={c} card={c} size="xs" />
            ))}
          </div>
        )}

        <ul className="hplayers">
          {h.players.map((p) => (
            <li key={p.name} className={`${p.you ? 'you' : ''} ${winners.has(p.name) ? 'won' : ''}`}>
              <span className="dot" style={{ background: avatarColor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
              <span className="nm">{p.name}{p.you && <small> (you)</small>}</span>
              <span className="hcards">
                {p.cards ? p.cards.map((c, i) => <PlayingCard key={i} card={c} size="xs" />) : null}
              </span>
              <span className="stk">{p.stack.toLocaleString()}</span>
            </li>
          ))}
        </ul>

        <div className="timeline">
          <div className="blindrow">
            {h.blindsPosted.map((b) => (
              <span key={b.player + b.kind}>{b.player} <small>{b.kind === 'small' ? 'SB' : 'BB'}</small> {b.amount}</span>
            ))}
          </div>
          {STREETS.map((street) => {
            const acts = h.actions.filter((a) => a.street === street);
            const cards = boardFor(h.board, street);
            if (acts.length === 0 && cards.length === 0) return null;
            let facing = street === 'preflop' ? h.blinds.big : 0; // preflop the big blind is already a bet
            return (
              <div className="st" key={street}>
                <div className="sthead">
                  <span>{street}</span>
                  {cards.length > 0 && (
                    <span className="stcards">
                      {cards.map((c) => (
                        <PlayingCard key={c} card={c} size="xs" />
                      ))}
                    </span>
                  )}
                </div>
                <ul>
                  {acts.map((a, i) => {
                    const el = <Act key={i} a={a} facing={facing} />;
                    if (a.action === 'raise') facing = a.to;
                    return el;
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}

export function History({ hands, onClose }: { hands: HandRecordView[]; onClose: () => void }) {
  return (
    <aside className="history hist">
      <header>
        <b>Hand history</b>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      {hands.length === 0 && <p className="muted pad">No finished hands yet.</p>}
      <div className="hlist">
        {hands.map((h, i) => (
          <Hand key={h.number} h={h} open={i === 0} />
        ))}
      </div>
    </aside>
  );
}
