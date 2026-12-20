import type { TableView } from '@poker/table';
import { boardCardDelay } from './pacing';

export type Cue = 'deal' | 'flip' | 'allIn' | 'fold' | 'check' | 'chips' | 'turn' | 'win' | 'lose';
export interface ScheduledCue {
  cue: Cue;
  /** Milliseconds after the view arrived. */
  delay: number;
}

/**
 * Which sound cues the change from `prev` to `view` calls for. Silent when there is no earlier view of the same
 * table (first view, or just after reconnecting), so joining mid-hand does not replay old events.
 */
export function soundCues(prev: TableView | null, view: TableView | null): ScheduledCue[] {
  if (!view || !prev || prev.tableId !== view.tableId) return [];
  const out: ScheduledCue[] = [];
  const sameHand = view.handNumber === prev.handNumber;

  if (!sameHand && view.phase === 'hand') {
    const dealt = view.seats.filter((s) => s?.hasCards).length * 2;
    for (let i = 0; i < Math.min(dealt, 8); i++) out.push({ cue: 'deal', delay: i * 90 });
  }
  // One flip per new board card, timed with the cards appearing on the felt.
  if (sameHand) {
    for (let i = prev.board.length; i < view.board.length; i++) {
      out.push({ cue: 'flip', delay: boardCardDelay(i, view.board.length) });
    }
  }

  if (sameHand) {
    view.seats.forEach((s, i) => {
      const a = s?.lastAction;
      const before = prev.seats[i]?.lastAction;
      if (!a || (before && before.action === a.action && before.to === a.to)) return;
      if (a.allIn && a.action !== 'fold' && a.action !== 'check') out.push({ cue: 'allIn', delay: 0 });
      else if (a.action === 'fold') out.push({ cue: 'fold', delay: 0 });
      else if (a.action === 'check') out.push({ cue: 'check', delay: 0 });
      else out.push({ cue: 'chips', delay: 0 });
    });
  }

  if (view.you !== null && view.toAct === view.you && prev.toAct !== view.you) out.push({ cue: 'turn', delay: 0 });

  if (view.result && !prev.result) {
    const mine = view.you !== null && view.result.payouts.some((x) => x.seat === view.you);
    out.push({ cue: mine ? 'win' : 'lose', delay: 500 });
  }
  return out;
}

/** Seconds left that deserve a tick (the last five of your own turn), or null. */
export function tickSecond(view: TableView | null, now: number): number | null {
  if (!view || view.you === null || view.toAct !== view.you || !view.deadline) return null;
  const left = Math.ceil((view.deadline - now) / 1000);
  return left <= 5 && left > 0 ? left : null;
}
