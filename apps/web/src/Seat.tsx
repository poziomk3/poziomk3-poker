import type { SeatView } from '@poker/table';
import { PlayingCard } from './PlayingCard';
import { avatarColor } from './layout';

interface Props {
  seat: SeatView;
  handNumber: number;
  active: boolean;
  mine: boolean;
  winner: number;
  /** Hide action badges (e.g. once the hand is over). Folds stay visible. */
  showBadge: boolean;
  /** Remaining ms and total ms for the turn ring; null when not this seat's turn. */
  timer: { deadline: number; totalMs: number } | null;
}

const LABEL: Record<string, string> = { fold: 'Fold', check: 'Check', call: 'Call', raise: 'Raise' };

export function Seat({ seat, handNumber, active, mine, winner, showBadge, timer }: Props) {
  const la = seat.lastAction;
  const actionText = la ? (la.allIn ? 'All-in' : la.action === 'call' ? `Call ${la.amount}` : la.action === 'raise' ? `Raise ${la.to}` : LABEL[la.action]) : null;
  const size = mine ? 'lg' : 'md';
  const remaining = timer ? Math.max(0, timer.deadline - Date.now()) : 0;
  return (
    <div className={`seat${active ? ' active' : ''}${seat.folded ? ' folded' : ''}${mine ? ' mine' : ''}${winner > 0 ? ' winner' : ''}${seat.inHand || seat.cards ? '' : ' idle'}`}>
      <div className="hole">
        {seat.cards ? (
          <>
            <PlayingCard key={`${handNumber}-a-${seat.cards[0]}`} card={seat.cards[0]} size={size} anim={mine ? 'deal' : 'flip'} delay={0} win={winner > 0} />
            <PlayingCard key={`${handNumber}-b-${seat.cards[1]}`} card={seat.cards[1]} size={size} anim={mine ? 'deal' : 'flip'} delay={mine ? 120 : 90} win={winner > 0} />
          </>
        ) : seat.hasCards ? (
          <>
            <PlayingCard key={`${handNumber}-a`} card={null} size={size} anim="deal" delay={0} />
            <PlayingCard key={`${handNumber}-b`} card={null} size={size} anim="deal" delay={120} />
          </>
        ) : null}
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
        {seat.isButton && <span className="dealer" title="Dealer">D</span>}
      </div>
      {actionText && (showBadge || la?.action === 'fold') && <div className={`badge ${la!.action}${la!.allIn ? ' allin' : ''}`} key={actionText}>{actionText}</div>}
      {seat.handName && <div className="handname">{seat.handName}</div>}
      {winner > 0 && <div className="plus" key={`w${handNumber}`}>+{winner.toLocaleString()}</div>}
    </div>
  );
}
