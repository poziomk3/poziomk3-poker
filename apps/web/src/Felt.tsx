import { useEffect, useState } from 'react';
import type { TableView } from '@poker/table';
import { ChipStack } from './Chips';
import { PlayingCard } from './PlayingCard';
import { Seat } from './Seat';
import { POT_POS, betPos, dealerPos, seatPos } from './layout';
import { useNow } from './useTable';

interface Props {
  view: TableView;
  onSit: (seat: number) => void;
}

export function Felt({ view, onSit }: Props) {
  const n = view.seats.length;
  const anchor = view.you ?? 0;
  const live = view.deadline !== null;
  useNow(live);

  const showResult = view.result !== null && view.phase !== 'hand';
  const wins = new Map<number, number>();
  if (showResult) for (const p of view.result!.payouts) wins.set(p.seat, p.amount);

  // The pot sweeps to the winner once the hand is over.
  const [swept, setSwept] = useState(false);
  useEffect(() => {
    setSwept(false);
    if (!showResult) return;
    const t = window.setTimeout(() => setSwept(true), 650);
    return () => window.clearTimeout(t);
  }, [showResult, view.handNumber]);

  const winnerSeat = showResult ? [...wins.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] : undefined;
  const sweepTo = winnerSeat !== undefined ? seatPos(winnerSeat, anchor, n) : POT_POS;
  const bets = view.seats.reduce((sum, x) => sum + (x?.bet ?? 0), 0);
  const collected = Math.max(0, view.pot - bets);
  const potValue = showResult ? (swept ? 0 : view.result!.payouts.reduce((s, p) => s + p.amount, 0)) : view.pot;

  return (
    <div className="felt-wrap">
      <div className="felt">
        <div className="rail" />
        <div className="logo" role="img" aria-label="p3poker" />

        <div className="pot-area" style={{ left: `${POT_POS.x}%`, top: `${POT_POS.y}%` }}>
          {showResult && potValue > 0 ? (
            <div className="pot-fly" style={{ ['--tx' as string]: `${(sweepTo.x - POT_POS.x) * 10}px`, ['--ty' as string]: `${(sweepTo.y - POT_POS.y) * 6}px` }}>
              <ChipStack amount={potValue} />
            </div>
          ) : (
            collected > 0 && <ChipStack amount={collected} label={false} />
          )}
          {!showResult && view.pot > 0 && <div className="pot-label">Pot {view.pot.toLocaleString()}</div>}
        </div>

        <div className="board">
          {[0, 1, 2, 3, 4].map((i) => {
            const c = view.board[i];
            return c ? (
              <PlayingCard key={`${view.handNumber}-${c}`} card={c} size="lg" anim="flip" delay={view.board.length === 3 ? i * 140 : 0} />
            ) : (
              <span key={i} className="card lg empty" />
            );
          })}
        </div>

        {showResult && (
          <div className="banner">
            {view.result!.payouts.map((p) => {
              const s = view.seats[p.seat];
              return (
                <span key={p.seat}>
                  <b>{s?.name ?? 'Player'}</b> wins {p.amount.toLocaleString()}
                  {s?.handName ? ` · ${s.handName}` : ''}
                </span>
              );
            })}
          </div>
        )}

        {(() => {
          const b = view.seats.findIndex((x) => x?.isButton);
          if (b === -1) return null;
          const d = dealerPos(b, anchor, n);
          return (
            <div className="dealer-btn" style={{ left: `${d.x}%`, top: `${d.y}%` }} title={`Dealer: ${view.seats[b]!.name}`}>
              <span>D</span>
            </div>
          );
        })()}

        {view.seats.map((seat, i) => {
          const p = seatPos(i, anchor, n);
          const b = betPos(i, anchor, n);
          const betNow = seat && seat.bet > 0;
          return (
            <div key={i}>
              {betNow && (
                <div
                  className="bet-spot"
                  key={`${view.handNumber}-${view.street}-${seat.bet}`}
                  style={{ left: `${b.x}%`, top: `${b.y}%`, ['--fx' as string]: `${(p.x - b.x) * 8}px`, ['--fy' as string]: `${(p.y - b.y) * 5}px` }}
                >
                  <ChipStack amount={seat.bet} />
                </div>
              )}
              <div className="seat-slot" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                {seat ? (
                  <Seat
                    seat={seat}
                    handNumber={view.handNumber}
                    active={view.toAct === i}
                    mine={view.you === i}
                    winner={wins.get(i) ?? 0}
                    board={view.board}
                    showBadge={!showResult}
                    timer={view.toAct === i && view.deadline ? { deadline: view.deadline, totalMs: view.settings.turnSeconds * 1000 } : null}
                  />
                ) : view.you === null ? (
                  <button className="sit" onClick={() => onSit(i)}>
                    Sit
                  </button>
                ) : (
                  <div className="empty-seat" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
