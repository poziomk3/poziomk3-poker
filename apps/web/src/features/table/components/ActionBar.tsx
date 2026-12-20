import type { Action } from '@poker/engine';
import type { TableView } from '@poker/table';
import { cx } from '@/shared/lib';
import { Button } from '@/shared/ui';
import type { Preset } from '../lib/betPresets';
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
  const span = legal.maxRaiseTo - legal.minRaiseTo;
  const pct = span > 0 ? ((raiseTo - legal.minRaiseTo) / span) * 100 : 100;
  const allIn = raiseTo >= legal.maxRaiseTo;
  const raiseMain = allIn ? 'All-in' : isBet ? 'Bet' : 'Raise';
  const raiseVerb = allIn ? 'All-in' : isBet ? 'Bet' : 'Raise to';
  return (
    <div className={s.controls}>
      <b className={s.title}>Your turn</b>
      {legal.canRaise && (
        <div className={s.sizing}>
          <div className={s.presets} style={{ ['--cols' as string]: presets.length }}>
            {presets.map((p) => (
              <button key={p.label} className={cx(s.chipbtn, raiseTo === p.to && s.on)} onClick={() => onRaiseTo(p.to)}>
                {p.label}
                <small>{p.to.toLocaleString()}</small>
              </button>
            ))}
          </div>
          <div className={s.slider}>
            <button
              className={s.step}
              aria-label="Smaller"
              onClick={() => onRaiseTo(Math.max(legal.minRaiseTo, raiseTo - bb))}
            >
              −
            </button>
            <input
              type="range"
              aria-label="Bet size"
              min={legal.minRaiseTo}
              max={legal.maxRaiseTo}
              step={1}
              value={raiseTo}
              style={{ ['--pct' as string]: `${pct}%` }}
              onChange={(e) => onRaiseTo(Number(e.target.value))}
            />
            <button
              className={s.step}
              aria-label="Larger"
              onClick={() => onRaiseTo(Math.min(legal.maxRaiseTo, raiseTo + bb))}
            >
              +
            </button>
            <input
              className={s.amount}
              type="number"
              aria-label="Amount"
              min={legal.minRaiseTo}
              max={legal.maxRaiseTo}
              value={raiseTo}
              onChange={(e) => onRaiseTo(Number(e.target.value))}
            />
          </div>
        </div>
      )}
      <div className={s.actions}>
        <Button variant="fold" aria-label="Fold" onClick={() => onAction({ type: 'fold' })}>
          <ActionLabel main="Fold" hotkey="F" />
        </Button>
        {legal.canCheck ? (
          <Button variant="check" aria-label="Check" onClick={() => onAction({ type: 'check' })}>
            <ActionLabel main="Check" hotkey="C" />
          </Button>
        ) : (
          <Button
            variant="call"
            aria-label={`Call ${legal.callAmount.toLocaleString()}`}
            onClick={() => onAction({ type: 'call' })}
          >
            <ActionLabel main="Call" sub={legal.callAmount.toLocaleString()} hotkey="C" />
          </Button>
        )}
        {legal.canRaise && (
          <Button
            variant="raise"
            aria-label={`${raiseVerb} ${raiseTo.toLocaleString()}`}
            onClick={() => onAction({ type: 'raise', to: raiseTo })}
          >
            <ActionLabel main={raiseMain} sub={raiseTo.toLocaleString()} hotkey="R" />
          </Button>
        )}
      </div>
    </div>
  );
}
