import { useEffect, useMemo, useState } from 'react';
import type { Action } from '@poker/engine';
import type { TableView } from '@poker/table';

interface Props {
  view: TableView;
  onAction: (a: Action) => void;
  onRebuy: () => void;
}

export function Controls({ view, onAction, onRebuy }: Props) {
  const me = view.you !== null ? (view.seats[view.you] ?? null) : null;
  const legal = view.legal;
  const [raiseTo, setRaiseTo] = useState(0);
  const bb = view.settings.blinds.big;

  useEffect(() => {
    if (legal?.canRaise) setRaiseTo((r) => Math.min(Math.max(r || legal.minRaiseTo, legal.minRaiseTo), legal.maxRaiseTo));
  }, [legal?.minRaiseTo, legal?.maxRaiseTo, legal?.canRaise, view.handNumber, view.street]);

  const maxBet = Math.max(0, ...view.seats.map((s) => s?.bet ?? 0));
  const myBet = me?.bet ?? 0;
  const presets = useMemo(() => {
    if (!legal?.canRaise) return [];
    const clamp = (v: number) => Math.min(Math.max(Math.round(v), legal.minRaiseTo), legal.maxRaiseTo);
    const base = Math.max(maxBet, myBet);
    const pot = view.pot;
    return [
      { label: 'Min', to: legal.minRaiseTo },
      { label: '½ Pot', to: clamp(base + 0.5 * (pot + legal.callAmount)) },
      { label: '¾ Pot', to: clamp(base + 0.75 * (pot + legal.callAmount)) },
      { label: 'Pot', to: clamp(base + (pot + legal.callAmount)) },
      { label: 'All-in', to: legal.maxRaiseTo },
    ];
  }, [legal, maxBet, myBet, view.pot]);

  // Hotkeys: F fold, C check/call, R raise/bet, A all-in.
  useEffect(() => {
    if (!legal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'f') onAction({ type: 'fold' });
      else if (k === 'c') onAction(legal.canCheck ? { type: 'check' } : { type: 'call' });
      else if (k === 'r' && legal.canRaise) onAction({ type: 'raise', to: raiseTo });
      else if (k === 'a' && legal.canRaise) onAction({ type: 'raise', to: legal.maxRaiseTo });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legal, raiseTo, onAction]);

  const rebuys = view.settings.rebuys;
  const showRebuy = !!me && rebuys.mode !== 'off' && me.stack < view.settings.startingStack && (!me.inHand || view.phase !== 'hand');

  if (!legal) {
    return (
      <div className="controls idle">
        {showRebuy && (
          <button className="btn gold" onClick={onRebuy}>
            Refill to {view.settings.startingStack.toLocaleString()}
          </button>
        )}
        <span className="hint">
          {me === null
            ? 'You are spectating'
            : view.phase !== 'hand'
              ? 'Next hand starting…'
              : me.folded
                ? 'You folded'
                : me.allIn
                  ? 'You are all-in'
                  : me.inHand
                    ? `Waiting for ${view.toAct !== null ? (view.seats[view.toAct]?.name ?? 'other players') : 'other players'}…`
                    : 'Waiting for the next hand…'}
        </span>
      </div>
    );
  }

  const isBet = maxBet === 0;
  const allIn = raiseTo >= legal.maxRaiseTo;
  return (
    <div className="controls">
      {legal.canRaise && (
        <div className="sizing">
          <div className="presets">
            {presets.map((p) => (
              <button key={p.label} className={`chipbtn${raiseTo === p.to ? ' on' : ''}`} onClick={() => setRaiseTo(p.to)}>
                {p.label}
                <small>{p.to}</small>
              </button>
            ))}
          </div>
          <div className="slider">
            <button className="step" onClick={() => setRaiseTo(Math.max(legal.minRaiseTo, raiseTo - bb))}>−</button>
            <input type="range" min={legal.minRaiseTo} max={legal.maxRaiseTo} step={1} value={raiseTo} onChange={(e) => setRaiseTo(Number(e.target.value))} />
            <button className="step" onClick={() => setRaiseTo(Math.min(legal.maxRaiseTo, raiseTo + bb))}>+</button>
            <input className="amount" type="number" min={legal.minRaiseTo} max={legal.maxRaiseTo} value={raiseTo} onChange={(e) => setRaiseTo(Number(e.target.value))} />
          </div>
        </div>
      )}
      <div className="actions">
        <button className="btn fold" onClick={() => onAction({ type: 'fold' })}>
          Fold <kbd>F</kbd>
        </button>
        {legal.canCheck ? (
          <button className="btn check" onClick={() => onAction({ type: 'check' })}>
            Check <kbd>C</kbd>
          </button>
        ) : (
          <button className="btn call" onClick={() => onAction({ type: 'call' })}>
            Call {legal.callAmount.toLocaleString()} <kbd>C</kbd>
          </button>
        )}
        {legal.canRaise && (
          <button className="btn raise" onClick={() => onAction({ type: 'raise', to: raiseTo })}>
            {allIn ? 'All-in' : isBet ? 'Bet' : 'Raise to'} {raiseTo.toLocaleString()} <kbd>R</kbd>
          </button>
        )}
      </div>
    </div>
  );
}
