import type { TableView } from '@poker/table';

/** A new board card appears this long after the action that caused it, so the bets are seen going in first. */
export const BOARD_DEAL_DELAY_MS = 380;
/** The three flop cards turn over one after another, this far apart. */
export const FLOP_STAGGER_MS = 170;

/** Delay before board card `index` appears, given how many board cards the new view has. */
export const boardCardDelay = (index: number, boardLength: number): number =>
  BOARD_DEAL_DELAY_MS + (boardLength === 3 ? index * FLOP_STAGGER_MS : 0);

/** How long an opponent's action stays on screen on its own before the next thing is shown. */
export const ACTION_GAP_MS = 750;

const sameAction = (a: NonNullable<TableView['seats'][number]>['lastAction'], b: typeof a) =>
  !!a && !!b && a.action === b.action && a.to === b.to && a.allIn === b.allIn;

/**
 * How long to wait, after `prev` was shown, before showing `next`. The server decides everything at once, so
 * when players fold, call or check instantly the table would flash through several actions in a blink. This
 * spaces out what other people do, but never makes you wait for the result of your own click.
 */
export function gapBefore(prev: TableView | null, next: TableView): number {
  if (!prev || prev.tableId !== next.tableId || prev.handNumber !== next.handNumber) return 0;
  const fresh: number[] = [];
  next.seats.forEach((seat, i) => {
    const action = seat?.lastAction;
    if (action && !sameAction(action, prev.seats[i]?.lastAction ?? null)) fresh.push(i);
  });
  if (fresh.length === 0) return 0;
  if (next.you !== null && fresh.every((i) => i === next.you)) return 0;
  return ACTION_GAP_MS;
}
