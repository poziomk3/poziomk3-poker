import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Action } from '@poker/engine';
import type { TableView } from '@poker/table';
import { useHotkey } from '@/shared/hooks';
import { betPresets } from '../lib/betPresets';
import { ActionBar } from './ActionBar';
import { WaitingBar } from './WaitingBar';

interface Props {
  view: TableView;
  onAction: (a: Action) => void;
  onRebuy: () => void;
}

/** The bar under the table: bet sizing and actions on your turn, otherwise a status line. */
export function Controls({ view, onAction, onRebuy }: Props) {
  const me = view.you !== null ? (view.seats[view.you] ?? null) : null;
  const legal = view.legal;
  const bb = view.settings.blinds.big;
  const [raiseTo, setRaiseTo] = useState(0);
  // The pre-action remembers which hand it was armed in, so it can never apply to any other one.
  const [armedIn, setArmedIn] = useState<number | null>(null);
  const preFold = armedIn === view.handNumber;
  const setPreFold = useCallback((on: boolean) => setArmedIn(on ? view.handNumber : null), [view.handNumber]);

  // Start each new street/hand at the minimum size; keep the player's choice within one decision.
  const ctx = `${view.handNumber}-${view.street}`;
  const lastCtx = useRef('');
  useEffect(() => {
    if (!legal?.canRaise) return;
    const fresh = lastCtx.current !== ctx;
    lastCtx.current = ctx;
    setRaiseTo((r) =>
      Math.min(Math.max(fresh ? legal.minRaiseTo : r || legal.minRaiseTo, legal.minRaiseTo), legal.maxRaiseTo),
    );
  }, [legal?.minRaiseTo, legal?.maxRaiseTo, legal?.canRaise, ctx]);

  // Pre-action: armed while waiting; fires the moment it becomes our turn (check if free, else fold), once.
  useEffect(() => {
    if (preFold && legal) {
      setPreFold(false);
      onAction(legal.canCheck ? { type: 'check' } : { type: 'fold' });
    }
  }, [preFold, legal, onAction, setPreFold]);

  const maxBet = Math.max(0, ...view.seats.map((s) => s?.bet ?? 0));
  const waiting = !legal && view.phase === 'hand' && !!me && me.inHand && !me.folded && !me.allIn;

  const presets = useMemo(
    () =>
      legal?.canRaise
        ? betPresets({ ...legal, maxBet, myBet: me?.bet ?? 0, pot: view.pot, street: view.street, bigBlind: bb })
        : [],
    [legal, maxBet, me?.bet, view.pot, view.street, bb],
  );

  // X toggles the Check/Fold pre-action while waiting; F/C/R/A act on our turn.
  useHotkey(
    useCallback((k) => k === 'x' && setPreFold(!preFold), [preFold, setPreFold]),
    waiting,
  );
  useHotkey(
    useCallback(
      (k) => {
        if (!legal) return;
        if (k === 'f') onAction({ type: 'fold' });
        else if (k === 'c') onAction(legal.canCheck ? { type: 'check' } : { type: 'call' });
        else if (k === 'r' && legal.canRaise) onAction({ type: 'raise', to: raiseTo });
        else if (k === 'a' && legal.canRaise) onAction({ type: 'raise', to: legal.maxRaiseTo });
      },
      [legal, raiseTo, onAction],
    ),
    !!legal,
  );

  if (!legal) {
    const rebuys = view.settings.rebuys;
    return (
      <WaitingBar
        view={view}
        me={me}
        waiting={waiting}
        preFold={preFold}
        onTogglePreFold={() => setPreFold(!preFold)}
        canRebuy={!!me && rebuys.mode !== 'off' && me.stack === 0 && (!me.inHand || view.phase !== 'hand')}
        onRebuy={onRebuy}
      />
    );
  }
  return (
    <ActionBar
      legal={legal}
      presets={presets}
      raiseTo={raiseTo}
      onRaiseTo={setRaiseTo}
      bigBlind={bb}
      isBet={maxBet === 0}
      onAction={onAction}
    />
  );
}
