import { useEffect, useState } from 'react';
import type { EmoteId, TableView } from '@poker/table';
import type { ActiveEmote } from '../lib/emotes';
import { useAmounts } from '@/shared/amounts';
import { POT_POS, betPos, cx, dealerPos, seatPos } from '@/shared/lib';
import { ChipStack, DealerButton, FeltTable, PlayingCard } from '@/shared/ui';
import { useNow } from '../hooks/useTable';
import { boardCardDelay } from '../lib/pacing';
import { useText } from '../messages';
import { Seat } from './Seat';
import s from './Felt.module.css';

interface Props {
  view: TableView;
  onSit: (seat: number) => void;
  /** Reactions being shown, by seat. */
  emotes?: Record<number, ActiveEmote>;
  /** Sends an emote from your own seat. */
  onEmote?: (id: EmoteId) => void;
  emoteCooling?: boolean;
  /** Turns some of your cards face up after the hand. */
  onShow?: (cards: number[]) => void;
}

/** The oval table: pot, board, dealer button, bets and every seat. */
export function Felt({ view, onSit, emotes, onEmote, emoteCooling, onShow }: Props) {
  const text = useText();
  const { format } = useAmounts();
  const n = view.seats.length;
  const anchor = view.you ?? 0;
  const me = view.you !== null ? view.seats[view.you] : null;
  const canShow = !!onShow && view.phase === 'between-hands' && !!me && me.inHand && me.shown.length < 2;
  useNow(view.deadline !== null);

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
  const potValue = showResult ? (swept ? 0 : view.result!.payouts.reduce((t, p) => t + p.amount, 0)) : view.pot;
  // Chips already pushed into the pot; bets still in front of players are drawn at their seats.
  const bets = view.seats.reduce((sum, x) => sum + (x?.bet ?? 0), 0);
  const collected = Math.max(0, view.pot - bets);
  const button = view.seats.findIndex((x) => x?.isButton);
  const dealer = button === -1 ? null : dealerPos(button, anchor, n);

  return (
    // The top leaves room for the cards of the seats along the top edge, which stand above their avatars. The bottom
    // leaves room for your seat and for the action panel in the corner, so the panel never covers the felt.
    <FeltTable padding="max(46px, 12.5vh) 3vw 198px" portraitPadding="64px 6vw 80px">
      {
        <>
          <div className={s.potArea} style={{ left: `${POT_POS.x}%`, top: `${POT_POS.y}%` }}>
            {showResult && potValue > 0 ? (
              <div
                className={s.potFly}
                style={{
                  ['--tx' as string]: `${(sweepTo.x - POT_POS.x) * 10}px`,
                  ['--ty' as string]: `${(sweepTo.y - POT_POS.y) * 6}px`,
                }}
              >
                <ChipStack amount={potValue} />
              </div>
            ) : (
              !showResult &&
              view.pot > 0 && (
                <>
                  <div className={s.potLabel}>{text('felt.pot', { amount: format(view.pot) })}</div>
                  <ChipStack amount={collected} label={false} pot />
                </>
              )
            )}
          </div>

          <div className={s.board}>
            {[0, 1, 2, 3, 4].map((i) => {
              const c = view.board[i];
              return c ? (
                <PlayingCard
                  key={`${view.handNumber}-${c}`}
                  card={c}
                  size="lg"
                  anim="flip"
                  delay={boardCardDelay(i, view.board.length)}
                />
              ) : (
                <PlayingCard key={i} card={null} size="lg" empty />
              );
            })}
          </div>

          {showResult && (
            <div className={cx('u-slide-in', s.banner)}>
              {view.result!.payouts.map((p) => {
                const seat = view.seats[p.seat];
                return (
                  <span key={p.seat}>
                    <b>{seat?.name ?? text('felt.player')}</b> {text('felt.wins', { amount: format(p.amount) })}
                    {seat?.handName ? ` · ${seat.handName}` : ''}
                  </span>
                );
              })}
            </div>
          )}

          {dealer && (
            <DealerButton x={dealer.x} y={dealer.y} title={text('felt.dealer', { name: view.seats[button]!.name })} />
          )}

          {view.seats.map((seat, i) => {
            const p = seatPos(i, anchor, n);
            const b = betPos(i, anchor, n);
            return (
              <div key={i}>
                {seat && seat.bet > 0 && (
                  <div
                    className={s.betSpot}
                    key={`${view.handNumber}-${view.street}-${seat.bet}`}
                    style={{
                      left: `${b.x}%`,
                      top: `${b.y}%`,
                      ['--fx' as string]: `${(p.x - b.x) * 8}px`,
                      ['--fy' as string]: `${(p.y - b.y) * 5}px`,
                    }}
                  >
                    <ChipStack amount={seat.bet} />
                  </div>
                )}
                <div
                  className={s.seatSlot}
                  // Your seat is above the others, so the emote picker is not covered by a neighbour.
                  style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: view.you === i ? 15 : undefined }}
                >
                  {seat ? (
                    <Seat
                      seat={seat}
                      handNumber={view.handNumber}
                      active={view.toAct === i}
                      mine={view.you === i}
                      winner={wins.get(i) ?? 0}
                      board={view.board}
                      showBadge={!showResult}
                      emote={emotes?.[i]}
                      emoteSide={p.x <= 50 ? 'right' : 'left'}
                      onEmote={onEmote}
                      emoteCooling={emoteCooling}
                      onShow={canShow && view.you === i ? onShow : undefined}
                      timer={
                        view.toAct === i && view.deadline
                          ? { deadline: view.deadline, totalMs: view.settings.turnSeconds * 1000 }
                          : null
                      }
                    />
                  ) : view.you === null ? (
                    <button className={s.sit} onClick={() => onSit(i)}>
                      {text('felt.sit')}
                    </button>
                  ) : (
                    <div className={s.emptySeat} />
                  )}
                </div>
              </div>
            );
          })}
        </>
      }
    </FeltTable>
  );
}
