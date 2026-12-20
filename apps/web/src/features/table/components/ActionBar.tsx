import type { Action } from '@poker/engine';
import type { TableView } from '@poker/table';
import { useAmounts } from '@/shared/amounts';
import { cx } from '@/shared/lib';
import { Button } from '@/shared/ui';
import { type Preset, presetLabel } from '../lib/betPresets';
import { useText } from '../messages';
import s from './Controls.module.css';

interface Props {
  legal: NonNullable<TableView['legal']>;
  presets: Preset[];
  raiseTo: number;
  onRaiseTo: (to: number) => void;
  bigBlind: number;
  /** Nobody has bet yet this street, so a raise is called a bet. */
  isBet: boolean;
  onAction: (a: Action) => void;
}

/** Shown on your turn: size presets, slider, and Fold / Check-Call / Raise. */
/** One line of words and, below it, the amount, so the three buttons always have the same shape. */
function ActionLabel({ main, sub, hotkey }: { main: string; sub?: string; hotkey: string }) {
  return (
    <>
      <span className={s.main}>{main}</span>
      <span className={s.sub}>{sub ?? '\u00a0'}</span>
      <kbd>{hotkey}</kbd>
    </>
  );
}

export function ActionBar({ legal, presets, raiseTo, onRaiseTo, bigBlind: bb, isBet, onAction }: Props) {
  const t = useText();
  const { mode, format, toInput, fromInput } = useAmounts();
  const span = legal.maxRaiseTo - legal.minRaiseTo;
  const pct = span > 0 ? ((raiseTo - legal.minRaiseTo) / span) * 100 : 100;
  const allIn = raiseTo >= legal.maxRaiseTo;
  const raiseMain = allIn ? t('actions.allIn') : isBet ? t('actions.bet') : t('actions.raise');
  const raiseAria = allIn
    ? t('actions.allInAmount', { amount: format(raiseTo) })
    : isBet
      ? t('actions.betAmount', { amount: format(raiseTo) })
      : t('actions.raiseTo', { amount: format(raiseTo) });
  return (
    <div className={s.controls}>
      <b className={s.title}>{t('actions.title')}</b>
      {legal.canRaise && (
        <div className={s.sizing}>
          <div className={s.presets} style={{ ['--cols' as string]: presets.length }}>
            {presets.map((p) => (
              <button key={p.id} className={cx(s.chipbtn, raiseTo === p.to && s.on)} onClick={() => onRaiseTo(p.to)}>
                {presetLabel(p.id, t)}
                <small>{format(p.to)}</small>
              </button>
            ))}
          </div>
          <div className={s.slider}>
            <button
              className={s.step}
              aria-label={t('actions.smaller')}
              onClick={() => onRaiseTo(Math.max(legal.minRaiseTo, raiseTo - bb))}
            >
              −
            </button>
            <input
              type="range"
              aria-label={t('actions.size')}
              min={legal.minRaiseTo}
              max={legal.maxRaiseTo}
              step={1}
              value={raiseTo}
              style={{ ['--pct' as string]: `${pct}%` }}
              onChange={(e) => onRaiseTo(Number(e.target.value))}
            />
            <button
              className={s.step}
              aria-label={t('actions.larger')}
              onClick={() => onRaiseTo(Math.min(legal.maxRaiseTo, raiseTo + bb))}
            >
              +
            </button>
            <input
              className={s.amount}
              type="number"
              aria-label={t('actions.amount')}
              min={toInput(legal.minRaiseTo)}
              max={toInput(legal.maxRaiseTo)}
              step={mode === 'bb' ? 0.5 : 1}
              value={toInput(raiseTo)}
              onChange={(e) => onRaiseTo(fromInput(Number(e.target.value)))}
            />
          </div>
        </div>
      )}
      <div className={s.actions}>
        <Button variant="fold" aria-label={t('actions.fold')} onClick={() => onAction({ type: 'fold' })}>
          <ActionLabel main={t('actions.fold')} hotkey="F" />
        </Button>
        {legal.canCheck ? (
          <Button variant="check" aria-label={t('actions.check')} onClick={() => onAction({ type: 'check' })}>
            <ActionLabel main={t('actions.check')} hotkey="C" />
          </Button>
        ) : (
          <Button
            variant="call"
            aria-label={t('actions.callAmount', { amount: format(legal.callAmount) })}
            onClick={() => onAction({ type: 'call' })}
          >
            <ActionLabel main={t('actions.call')} sub={format(legal.callAmount)} hotkey="C" />
          </Button>
        )}
        {legal.canRaise && (
          <Button variant="raise" aria-label={raiseAria} onClick={() => onAction({ type: 'raise', to: raiseTo })}>
            <ActionLabel main={raiseMain} sub={format(raiseTo)} hotkey="R" />
          </Button>
        )}
      </div>
    </div>
  );
}
