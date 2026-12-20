import type { TableView } from '@poker/table';

/**
 * The deadline in this browser's clock. The server's deadline is a time on the server's clock; if this browser's
 * clock is ahead or behind, a countdown drawn from it would end too early (and sit at "0" while the server still
 * waits) or too late. The server stamps every message with its own time, so the difference is known on arrival.
 */
export function localDeadline(
  deadline: number | null,
  serverNow: number | undefined,
  clientNow: number,
): number | null {
  if (deadline === null || serverNow === undefined) return deadline;
  return deadline - (serverNow - clientNow);
}

/** The view with its deadline expressed in this browser's clock. */
export function withLocalClock(view: TableView, serverNow: number | undefined, clientNow = Date.now()): TableView {
  const deadline = localDeadline(view.deadline, serverNow, clientNow);
  return deadline === view.deadline ? view : { ...view, deadline };
}
