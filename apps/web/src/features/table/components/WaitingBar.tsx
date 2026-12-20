import type { SeatView, TableView } from '@poker/table';
import { cx } from '@/shared/lib';
import { Button } from '@/shared/ui';
import s from './Controls.module.css';

interface Props {
  view: TableView;
  me: SeatView | null;
  /** In the hand but not to act: the check/fold pre-action can be armed. */
  waiting: boolean;
  preFold: boolean;
  onTogglePreFold: () => void;
  canShow: boolean;
  canRebuy: boolean;
  onShow: (cards: number[]) => void;
  onRebuy: () => void;
}

function hint(view: TableView, me: SeatView | null, preFold: boolean): string {
  if (me === null) return 'You are spectating';
  if (view.phase !== 'hand') return 'Next hand starting…';
  if (me.folded) return 'You folded';
  if (me.allIn) return 'You are all-in';
  if (!me.inHand) return 'Waiting for the next hand…';
  if (preFold) return 'Will check/fold on your turn';
  const who = view.toAct !== null ? (view.seats[view.toAct]?.name ?? 'other players') : 'other players';
  return `Waiting for ${who}…`;
}

/** Shown when it is not your turn: pre-action, show-cards, refill and a status line. */
export function WaitingBar({ view, me, waiting, preFold, onTogglePreFold, canShow, canRebuy, onShow, onRebuy }: Props) {
  return (
    <div className={cx(s.controls, s.idle)}>
      <span className={s.hint}>{hint(view, me, preFold)}</span>
      {waiting && (
        <Button
          variant="pre"
          className={s.wide}
          on={preFold}
          onClick={onTogglePreFold}
          title="Check if it is free, otherwise fold, as soon as it is your turn. It works once, then you arm it again."
        >
          {preFold ? '✓ ' : ''}Check / Fold <kbd>X</kbd>
        </Button>
      )}
      {canShow && me && (
        <>
          <span className={s.showTitle}>Show your cards</span>
          <div className={s.actions}>
            <Button variant="gold" onClick={() => onShow([0, 1])}>
              <span className={s.main}>Both</span>
            </Button>
            {!me.shown.includes(0) && (
              <Button variant="gold" onClick={() => onShow([0])}>
                <span className={s.main}>Left</span>
              </Button>
            )}
            {!me.shown.includes(1) && (
              <Button variant="gold" onClick={() => onShow([1])}>
                <span className={s.main}>Right</span>
              </Button>
            )}
          </div>
        </>
      )}
      {canRebuy && (
        <Button variant="gold" className={s.wide} onClick={onRebuy}>
          Refill to {view.settings.startingStack.toLocaleString()}
        </Button>
      )}
    </div>
  );
}
