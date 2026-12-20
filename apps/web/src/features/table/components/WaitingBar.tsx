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
      {waiting && (
        <Button
          variant="pre"
          on={preFold}
          onClick={onTogglePreFold}
          title="Check if it is free, otherwise fold, as soon as it is your turn"
        >
          {preFold ? '✓ ' : ''}Check / Fold <kbd>X</kbd>
        </Button>
      )}
      {canShow && me && (
        <div className={s.showrow}>
          <span className="u-muted">Show cards:</span>
          <Button variant="gold" small onClick={() => onShow([0, 1])}>
            Both
          </Button>
          {!me.shown.includes(0) && (
            <Button variant="gold" small onClick={() => onShow([0])}>
              Left
            </Button>
          )}
          {!me.shown.includes(1) && (
            <Button variant="gold" small onClick={() => onShow([1])}>
              Right
            </Button>
          )}
        </div>
      )}
      {canRebuy && (
        <Button variant="gold" onClick={onRebuy}>
          Refill to {view.settings.startingStack.toLocaleString()}
        </Button>
      )}
      <span className={s.hint}>{hint(view, me, preFold)}</span>
    </div>
  );
}
