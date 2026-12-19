import { useEffect, useRef } from 'react';
import type { TableView } from '@poker/table';
import { sounds } from './sound';

/** Plays cues by diffing consecutive table views. Silent on the first view after (re)connecting. */
export function useGameSounds(view: TableView | null): void {
  const prev = useRef<TableView | null>(null);

  useEffect(() => {
    const p = prev.current;
    prev.current = view;
    if (!view || !p || p.tableId !== view.tableId) return;

    if (view.handNumber !== p.handNumber && view.phase === 'hand') {
      const dealt = view.seats.filter((s) => s?.hasCards).length * 2;
      for (let i = 0; i < Math.min(dealt, 8); i++) window.setTimeout(sounds.deal, i * 90);
    }
    if (view.board.length > p.board.length && view.handNumber === p.handNumber) sounds.flip();

    if (view.handNumber === p.handNumber) {
      view.seats.forEach((s, i) => {
        const a = s?.lastAction;
        const before = p.seats[i]?.lastAction;
        if (!a || (before && before.action === a.action && before.to === a.to)) return;
        if (a.allIn && a.action !== 'fold' && a.action !== 'check') sounds.allIn();
        else if (a.action === 'fold') sounds.fold();
        else if (a.action === 'check') sounds.check();
        else sounds.chips();
      });
    }

    if (view.you !== null && view.toAct === view.you && p.toAct !== view.you) sounds.turn();

    if (view.result && !p.result) {
      const mine = view.you !== null && view.result.payouts.some((x) => x.seat === view.you);
      window.setTimeout(mine ? sounds.win : sounds.lose, 500);
    }
  }, [view]);
}

/** Ticks during the last 5 seconds of your own turn. */
export function useTurnTicks(view: TableView | null, now: number): void {
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!view || view.you === null || view.toAct !== view.you || !view.deadline) {
      last.current = null;
      return;
    }
    const left = Math.ceil((view.deadline - now) / 1000);
    if (left <= 5 && left > 0 && last.current !== left) {
      last.current = left;
      sounds.tick();
    }
  }, [view, now]);
}
