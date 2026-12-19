import { useEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '@poker/engine';
import type { TableView } from '@poker/table';

interface Props {
  view: TableView;
  onAction: (a: Action) => void;
  onRebuy: () => void;
  onShow: (cards: number[]) => void;
}

interface Preset { label: string; to: number }

export function Controls({ view, onAction, onRebuy, onShow }: Props) {
  const me = view.you !== null ? (view.seats[view.you] ?? null) : null;
  const legal = view.legal;
  const [raiseTo, setRaiseTo] = useState(0);
  const [preFold, setPreFold] = useState(false);
  const bb = view.settings.blinds.big;

  // Start each new street/hand at the minimum size; keep the player's choice within one decision.
  const ctx = `${view.handNumber}-${view.street}`;
  const lastCtx = useRef('');
  useEffect(() => {
    if (!legal?.canRaise) return;
    const fresh = lastCtx.current !== ctx;
    lastCtx.current = ctx;
    setRaiseTo((r) => Math.min(Math.max(fresh ? legal.minRaiseTo : r || legal.minRaiseTo, legal.minRaiseTo), legal.maxRaiseTo));
  }, [legal?.minRaiseTo, legal?.maxRaiseTo, legal?.canRaise, ctx]);

  // Pre-action: armed while waiting; fires the moment it becomes our turn (check if free, else fold).
  useEffect(() => setPreFold(false), [view.handNumber]);
  useEffect(() => {
    if (preFold && legal) {
      setPreFold(false);
      onAction(legal.canCheck ? { type: 'check' } : { type: 'fold' });
    }
  }, [preFold, legal, onAction]);

  const maxBet = Math.max(0, ...view.seats.map((s) => s?.bet ?? 0));
  const myBet = me?.bet ?? 0;

  // X toggles the Check/Fold pre-action while waiting for our turn.
  const waiting = !legal && view.phase === 'hand' && !!me && me.inHand && !me.folded && !me.allIn;
  useEffect(() => {
    if (!waiting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === 'x') setPreFold((v) => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [waiting]);

  const presets = useMemo<Preset[]>(() => {
    if (!legal?.canRaise) return [];
    const clamp = (v: number) => Math.min(Math.max(Math.round(v), legal.minRaiseTo), legal.maxRaiseTo);
    const base = Math.max(maxBet, myBet);
    const pot = (f: number) => clamp(base + f * (view.pot + legal.callAmount));
    let list: Preset[];
    if (view.street === 'preflop' && maxBet <= bb) {
      // Opening: sizes in big blinds.
      list = [2, 2.5, 3, 4].map((m) => ({ label: `${m}x`, to: clamp(m * bb) }));
      list.push({ label: 'Pot', to: pot(1) });
    } else if (maxBet === 0) {
      list = [['⅓ Pot', 1 / 3], ['½ Pot', 0.5], ['⅔ Pot', 2 / 3], ['¾ Pot', 0.75], ['Pot', 1]].map(([label, f]) => ({ label: label as string, to: pot(f as number) }));
    } else {
      // Facing a bet or raise: multiples of the bet, then pot fractions.
      list = [
        { label: '2.5x', to: clamp(2.5 * maxBet) },
        { label: '3x', to: clamp(3 * maxBet) },
        { label: '4x', to: clamp(4 * maxBet) },
        { label: '½ Pot', to: pot(0.5) },
        { label: 'Pot', to: pot(1) },
      ];
    }
    list = [{ label: 'Min', to: legal.minRaiseTo }, ...list, { label: 'All-in', to: legal.maxRaiseTo }];
    // One button per amount; when sizes collapse to the same chips, keep the later (more specific) label.
    const tos = list.map((x) => x.to);
    return list.filter((x, i) => tos.lastIndexOf(x.to) === i);
  }, [legal, maxBet, myBet, view.pot, view.street, bb]);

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
  const showRebuy = !!me && rebuys.mode !== 'off' && me.stack === 0 && (!me.inHand || view.phase !== 'hand');

  if (!legal) {
    const canShow = view.phase === 'between-hands' && !!me && me.inHand && me.shown.length < 2;
    return (
      <div className="controls idle">
        {waiting && (
          <button className={`btn pre${preFold ? ' on' : ''}`} onClick={() => setPreFold(!preFold)} title="Check if it is free, otherwise fold, as soon as it is your turn">
            {preFold ? '✓ ' : ''}Check / Fold <kbd>X</kbd>
          </button>
        )}
        {canShow && (
          <div className="showrow">
            <span className="muted">Show cards:</span>
            <button className="btn gold small" onClick={() => onShow([0, 1])}>Both</button>
            {!me.shown.includes(0) && <button className="btn gold small" onClick={() => onShow([0])}>Left</button>}
            {!me.shown.includes(1) && <button className="btn gold small" onClick={() => onShow([1])}>Right</button>}
          </div>
        )}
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
                    ? preFold
                      ? 'Will check/fold on your turn'
                      : `Waiting for ${view.toAct !== null ? (view.seats[view.toAct]?.name ?? 'other players') : 'other players'}…`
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
                <small>{p.to.toLocaleString()}</small>
              </button>
            ))}
          </div>
          <div className="slider">
            <button className="step" onClick={() => setRaiseTo(Math.max(legal.minRaiseTo, raiseTo - bb))}>−</button>
            <input
              type="range"
              min={legal.minRaiseTo}
              max={legal.maxRaiseTo}
              step={1}
              value={raiseTo}
              style={{ ['--pct' as string]: `${legal.maxRaiseTo > legal.minRaiseTo ? ((raiseTo - legal.minRaiseTo) / (legal.maxRaiseTo - legal.minRaiseTo)) * 100 : 100}%` }}
              onChange={(e) => setRaiseTo(Number(e.target.value))}
            />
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
