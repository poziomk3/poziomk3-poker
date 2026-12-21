import { useMemo } from 'react';
import type { Card } from '@poker/engine';
import type { SeatView } from '@poker/table';
import { type Format, useAmounts } from '@/shared/amounts';
import { cx } from '@/shared/lib';
import { Avatar, PlayingCard } from '@/shared/ui';
import { WifiOff } from 'lucide-react';
import type { EmoteId } from '@poker/table';
import { type ActiveEmote, frostsSeat } from '../lib/emotes';
import { handInfo } from '../lib/handInfo';
import { type Text, useText } from '../messages';
import { barScale } from '../lib/turnBar';
import { EmoteBubble, Snowfall } from './EmoteBubble';
import { EmoteButton } from './EmoteButton';
import { ShowCards } from './ShowCards';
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
  /** A reaction being shown, and which side of the avatar it appears on (towards the middle of the table). */
  emote?: ActiveEmote;
  emoteSide?: 'left' | 'right';
  /** Your own seat only: lets you send an emote, from a button beside the plate. */
  onEmote?: (id: EmoteId) => void;
  emoteCooling?: boolean;
  /** Your own seat after the hand: turns some of your cards face up. Only given while that is possible. */
  onShow?: (cards: number[]) => void;
}

function actionLabel(la: NonNullable<SeatView['lastAction']>, t: Text, fmt: Format): string {
  if (la.allIn) return t('seat.allInBadge');
  if (la.action === 'call') return t('seat.call', { amount: fmt(la.amount) });
  if (la.action === 'raise') return t('seat.raise', { to: fmt(la.to) });
  return la.action === 'fold' ? t('seat.fold') : t('seat.check');
}

/**
 * The bottom edge of the name plate. On your turn it is the turn timer: a bar that empties exactly when the time is up.
 * The empty track is always drawn, so the plate keeps its size whether or not it is the seat's turn.
 */
function TurnBar({ timer }: { timer: Props['timer'] }) {
  const t = useText();
  // Worked out once per deadline. The seat re-renders twice a second for the countdown, and a different
  // duration on a running animation changes its progress, so the bar would empty long before the time is up.
  const deadline = timer?.deadline ?? null;
  const remaining = useMemo(() => (deadline === null ? 0 : Math.max(0, deadline - Date.now())), [deadline]);
  if (!timer) return <div className={s.timer} aria-hidden="true" />;
  return (
    <div className={s.timer} role="timer" aria-label={t('seat.timer')}>
      <div
        key={timer.deadline}
        className={s.timerFill}
        style={{ animationDuration: `${remaining}ms`, transform: `scaleX(${barScale(remaining, timer.totalMs)})` }}
      />
    </div>
  );
}

export function Seat({
  seat,
  handNumber,
  active,
  mine,
  winner,
  board,
  showBadge,
  timer,
  emote,
  emoteSide = 'right',
  onEmote,
  emoteCooling = false,
  onShow,
}: Props) {
  const t = useText();
  const { format } = useAmounts();
  const la = seat.lastAction;
  const actionText = la ? actionLabel(la, t, format) : null;
  const showAction = !!la && !!actionText && (showBadge || la.action === 'fold');
  // Everyone's cards are the same size as yours, so an opponent's hand is as easy to read.
  const size = 'lg';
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
        active && s.active,
        seat.folded && s.folded,
        mine && s.mine,
        winner > 0 && s.winner,
        emote && frostsSeat(emote.id) && s.frozen,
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
        {emote && frostsSeat(emote.id) && <Snowfall key={`snow-${emote.key}`} />}
        {emote && <EmoteBubble key={emote.key} emote={emote} side={emoteSide} />}
        <Avatar name={seat.name} playerId={seat.playerId} size="lg" className={s.avatar}>
          {!seat.connected && (
            <span className={s.offline} title={t('seat.disconnected')}>
              <WifiOff aria-hidden="true" />
            </span>
          )}
        </Avatar>
        <div className={s.plate}>
          {mine && onEmote && (
            // On the side away from where reactions appear, so the two never overlap.
            <div className={cx(s.emoteSlot, emoteSide === 'right' ? s.slotLeft : s.slotRight)}>
              <EmoteButton onPick={onEmote} cooling={emoteCooling} />
            </div>
          )}
          <div className={s.name} title={seat.name}>
            {seat.name}
          </div>
          <div className={s.stack}>{seat.allIn ? t('seat.allIn') : format(seat.stack)}</div>
          <TurnBar timer={timer} />
          {have && (
            <div className={cx(s.have, s[`tier${have.tier}`])} key={have.id} title={t('seat.hand')}>
              {t(`hand.${have.id}`)}
            </div>
          )}
        </div>
        {(winner > 0 || onShow) && (
          // Under the plate, where there is always room. Above the cards the top seats have none to spare. It is
          // not part of the plate, so a fold, which greys the plate out, leaves these buttons as they are.
          <div className={s.below}>
            {winner > 0 && (
              <div className={s.plus} key={`w${handNumber}`}>
                +{format(winner)}
              </div>
            )}
            {onShow && <ShowCards shown={seat.shown} onShow={onShow} />}
          </div>
        )}
      </div>
      {(showAction || seat.handName) && (
        // One column above the cards, so what the seat did and what it holds never sit on each other.
        <div className={s.callouts}>
          {showAction && la && (
            <div className={cx(s.badge, s[la.action], la.allIn && s.allin)} key={actionText}>
              {actionText}
            </div>
          )}
          {seat.handName && <div className={s.handname}>{seat.handName}</div>}
        </div>
      )}
    </div>
  );
}
