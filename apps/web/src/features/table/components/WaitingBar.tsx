import type { SeatView, TableView } from '@poker/table';
import { useAmounts } from '@/shared/amounts';
import { cx } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { type Text, useText } from '../messages';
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

function hint(view: TableView, me: SeatView | null, preFold: boolean, t: Text): string {
  if (me === null) return t('wait.spectating');
  if (view.phase !== 'hand') return t('wait.nextHand');
  if (me.folded) return t('wait.folded');
  if (me.allIn) return t('wait.allIn');
  if (!me.inHand) return t('wait.sittingOut');
  if (preFold) return t('wait.preFold');
  const who = (view.toAct !== null && view.seats[view.toAct]?.name) || t('wait.others');
  return t('wait.for', { who });
}

/** Shown when it is not your turn: pre-action, show-cards, refill and a status line. */
export function WaitingBar({ view, me, waiting, preFold, onTogglePreFold, canShow, canRebuy, onShow, onRebuy }: Props) {
  const t = useText();
  const { format } = useAmounts();
  return (
    <div className={cx(s.controls, s.idle)}>
      <span className={s.hint}>{hint(view, me, preFold, t)}</span>
      {waiting && (
        <Button
          variant="pre"
          className={s.wide}
          on={preFold}
          onClick={onTogglePreFold}
          title={t('wait.checkFold.hint')}
        >
          {preFold ? '✓ ' : ''}
          {t('wait.checkFold')} <kbd>X</kbd>
        </Button>
      )}
      {canShow && me && (
        <>
          <span className={s.showTitle}>{t('wait.show')}</span>
          <div className={s.actions}>
            <Button variant="gold" onClick={() => onShow([0, 1])}>
              <span className={s.main}>{t('wait.both')}</span>
            </Button>
            {!me.shown.includes(0) && (
              <Button variant="gold" onClick={() => onShow([0])}>
                <span className={s.main}>{t('wait.left')}</span>
              </Button>
            )}
            {!me.shown.includes(1) && (
              <Button variant="gold" onClick={() => onShow([1])}>
                <span className={s.main}>{t('wait.right')}</span>
              </Button>
            )}
          </div>
        </>
      )}
      {canRebuy && (
        <Button variant="gold" className={s.wide} onClick={onRebuy}>
          {t('wait.refill', { chips: format(view.settings.startingStack) })}
        </Button>
      )}
    </div>
  );
}
