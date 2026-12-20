import { useMemo } from 'react';
import type { Card } from '@poker/engine';
import type { SeatView } from '@poker/table';
import { cx } from '@/shared/lib';
import { Avatar, PlayingCard } from '@/shared/ui';
import { handInfo } from '../lib/handInfo';
import { ringArc, ringOffset } from '../lib/ring';
import s from './Seat.module.css';

interface Props {
  seat: SeatView;
  handNumber: number;
  active: boolean;
  mine: boolean;
  /** Chips won this hand (0 if none). */
  winner: number;
  /** Community cards revealed so far, to describe the viewer's own hand. */
  board: Card[];
  /** Hide action badges (e.g. once the hand is over). Folds stay visible. */
  showBadge: boolean;
  /** Deadline and total length of the turn timer; null when it is not this seat's turn. */
  timer: { deadline: number; totalMs: number } | null;
  /** Hold the cards below the name instead of above it (seats in the top half of the table). */
  below?: boolean;
}

const LABEL: Record<string, string> = { fold: 'Fold', check: 'Check', call: 'Call', raise: 'Raise' };

function actionLabel(la: NonNullable<SeatView['lastAction']>): string {
  if (la.allIn) return 'All-in';
  if (la.action === 'call') return `Call ${la.amount}`;
  if (la.action === 'raise') return `Raise ${la.to}`;
  return LABEL[la.action] ?? la.action;
}

const ARC = ringArc();

/** The turn timer: an arc around the avatar that shrinks clockwise and is gone exactly when the time is. */
function TurnRing({ timer }: { timer: NonNullable<Props['timer']> }) {
  // Worked out once per deadline. The seat re-renders twice a second for the countdown, and a different
  // duration on a running animation changes its progress, so the ring would finish long before the time is up.
  const remaining = useMemo(() => Math.max(0, timer.deadline - Date.now()), [timer.deadline]);
  return (
    <svg className={s.ring} viewBox="0 0 40 40">
      <path className={s.track} d={ARC.d} pathLength={100} />
      <path
        key={timer.deadline}
        className={s.progress}
        d={ARC.d}
        pathLength={100}
        style={{
          animationDuration: `${remaining}ms`,
          strokeDashoffset: ringOffset(remaining, timer.totalMs),
        }}
      />
    </svg>
  );
}

export function Seat({ seat, handNumber, active, mine, winner, board, showBadge, timer, below }: Props) {
  const la = seat.lastAction;
  const actionText = la ? actionLabel(la) : null;
  const size = mine ? 'lg' : 'md';
  const have =
    mine && showBadge && seat.cards && !seat.folded
      ? handInfo(
          seat.cards.filter((c): c is Card => !!c),
          board,
        )
      : null;

  return (
    <div
      className={cx(
        s.seat,
        below && s.below,
        active && s.active,
        seat.folded && s.folded,
        mine && s.mine,
        winner > 0 && s.winner,
        !(seat.inHand || seat.cards) && s.idle,
      )}
    >
      <div className={s.hole}>
        {[0, 1].map((i) => {
          const c = seat.cards?.[i] ?? null;
          if (c) {
            return (
              <PlayingCard
                key={`${handNumber}-${i}-${c}`}
                card={c}
                size={size}
                anim={mine ? 'deal' : 'flip'}
                delay={mine ? i * 120 : 90 * i}
                win={winner > 0}
              />
            );
          }
          // Unknown card: face down while the player still holds live cards, nothing otherwise.
          return seat.hasCards ? (
            <PlayingCard key={`${handNumber}-${i}`} card={null} size={size} anim="deal" delay={i * 120} />
          ) : null;
        })}
      </div>
      <div className={s.id}>
        <Avatar name={seat.name} size="lg" className={s.avatar}>
          {timer && <TurnRing timer={timer} />}
          {!seat.connected && (
            <span className={s.offline} title="Disconnected">
              !
            </span>
          )}
        </Avatar>
        <div className={s.plate}>
          <div className={s.name} title={seat.name}>
            {seat.name}
          </div>
          <div className={s.stack}>{seat.allIn ? 'ALL-IN' : seat.stack.toLocaleString()}</div>
          {have && (
            <div className={cx(s.have, s[`tier${have.tier}`])} key={have.text} title="Your current hand">
              {have.text}
            </div>
          )}
        </div>
      </div>
      {la && actionText && (showBadge || la.action === 'fold') && (
        <div className={cx(s.badge, s[la.action], la.allIn && s.allin)} key={actionText}>
          {actionText}
        </div>
      )}
      {seat.handName && <div className={s.handname}>{seat.handName}</div>}
      {winner > 0 && (
        <div className={s.plus} key={`w${handNumber}`}>
          +{winner.toLocaleString()}
        </div>
      )}
    </div>
  );
}
