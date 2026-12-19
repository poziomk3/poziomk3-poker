import type { Card } from '@poker/engine';
import type { SeatView } from '@poker/table';
import { handInfo } from './handInfo';
import { PlayingCard } from './PlayingCard';
import { avatarColor } from './layout';

interface Props {
  seat: SeatView;
  handNumber: number;
  active: boolean;
  mine: boolean;
  winner: number;
  /** Community cards revealed so far, to describe the viewer's own hand. */
  board: Card[];
  /** Hide action badges (e.g. once the hand is over). Folds stay visible. */
  showBadge: boolean;
  /** Remaining ms and total ms for the turn ring; null when not this seat's turn. */
  timer: { deadline: number; totalMs: number } | null;
}

const LABEL: Record<string, string> = { fold: 'Fold', check: 'Check', call: 'Call', raise: 'Raise' };

export function Seat({ seat, handNumber, active, mine, winner, board, showBadge, timer }: Props) {
  const la = seat.lastAction;
  const actionText = la ? (la.allIn ? 'All-in' : la.action === 'call' ? `Call ${la.amount}` : la.action === 'raise' ? `Raise ${la.to}` : LABEL[la.action]) : null;
  const size = mine ? 'lg' : 'md';
  const have = mine && showBadge && seat.cards && !seat.folded ? handInfo(seat.cards.filter((c): c is Card => !!c), board) : null;
  const remaining = timer ? Math.max(0, timer.deadline - Date.now()) : 0;
  return (
    <div className={`seat${active ? ' active' : ''}${seat.folded ? ' folded' : ''}${mine ? ' mine' : ''}${winner > 0 ? ' winner' : ''}${seat.inHand || seat.cards ? '' : ' idle'}`}>
      <div className="hole">
        {[0, 1].map((i) => {
          const c = seat.cards?.[i] ?? null;
          if (c) {
            return <PlayingCard key={`${handNumber}-${i}-${c}`} card={c} size={size} anim={mine ? 'deal' : 'flip'} delay={mine ? i * 120 : 90 * i} win={winner > 0} />;
          }
          // Unknown card: face down while the player still holds live cards, nothing otherwise.
          return seat.hasCards ? <PlayingCard key={`${handNumber}-${i}`} card={null} size={size} anim="deal" delay={i * 120} /> : null;
        })}
      </div>
      <div className="plate">
        <div className="avatar" style={{ background: avatarColor(seat.name) }}>
          {seat.name.slice(0, 1).toUpperCase()}
          {timer && (
            <svg className="ring" viewBox="0 0 40 40">
              <circle className="track" cx="20" cy="20" r="18" />
              <circle
                key={timer.deadline}
                className="progress"
                cx="20"
                cy="20"
                r="18"
                pathLength={100}
                style={{
                  animationDuration: `${remaining}ms`,
                  strokeDashoffset: 100 - Math.min(100, (remaining / timer.totalMs) * 100),
                }}
              />
            </svg>
          )}
          {!seat.connected && <span className="offline" title="Disconnected">!</span>}
        </div>
        <div className="info">
          <div className="name" title={seat.name}>{seat.name}</div>
          <div className="stack">{seat.allIn ? 'ALL-IN' : seat.stack.toLocaleString()}</div>
        </div>
      </div>
      {actionText && (showBadge || la?.action === 'fold') && <div className={`badge ${la!.action}${la!.allIn ? ' allin' : ''}`} key={actionText}>{actionText}</div>}
      {have && (
        <div className={`youhave tier${have.tier}`} key={have.text} title="Your current hand">
          {have.text}
        </div>
      )}
      {seat.handName && <div className="handname">{seat.handName}</div>}
      {winner > 0 && <div className="plus" key={`w${handNumber}`}>+{winner.toLocaleString()}</div>}
    </div>
  );
}
