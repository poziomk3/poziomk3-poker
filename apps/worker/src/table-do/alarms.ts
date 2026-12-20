import type { TableState } from '@poker/table';

/** Idle tables (no sockets, nothing scheduled) are deleted after this long. */
export const EXPIRE_MS = 6 * 60 * 60 * 1000;
/** Never schedule an alarm closer than this, so a tick cannot spin. */
const MIN_DELAY_MS = 50;

export interface Presence {
  /** At least one socket is connected. */
  anyone: boolean;
  /** A hand is being played. */
  handActive: boolean;
}

export const isHandActive = (state: TableState): boolean => state.hand !== null && state.hand.street !== 'complete';

/**
 * Whether the table clock should run. With nobody connected a running hand is finished (so chips are
 * settled) but no new hand starts.
 */
export const shouldTick = ({ anyone, handActive }: Presence): boolean => anyone || handActive;

/** Time of the next alarm: the game's next deadline while it matters, otherwise an expiry check. */
export function nextAlarmAt(wakeup: number | null, presence: Presence, now: number): number {
  const at = wakeup !== null && shouldTick(presence) ? wakeup : now + EXPIRE_MS;
  return Math.max(at, now + MIN_DELAY_MS);
}

/** True when a table nobody is using has been idle long enough to delete. */
export function shouldExpire(presence: Presence, lastActivity: number, now: number): boolean {
  return !presence.anyone && !presence.handActive && now - lastActivity >= EXPIRE_MS;
}
