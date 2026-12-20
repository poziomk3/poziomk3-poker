import { type ClientMessage, EmoteLimiter, type ServerMessage, type Table, TableError, isEmoteId } from '@poker/table';

/** Who is on the other end of a socket. Set from trusted headers when the socket is accepted. */
export interface Attachment {
  playerId: string;
  name: string;
}

export type Outcome =
  /** The table changed: persist it and send everyone their new view. */
  | { kind: 'changed' }
  /** Answer only the sender (an error, or a private payload such as history). */
  | { kind: 'reply'; message: ServerMessage }
  /** Show everyone this message. Nothing about the table changed, so nothing is saved. */
  | { kind: 'relay'; message: ServerMessage };

const MAX_MESSAGE_LENGTH = 2000;

const error = (message: string): Outcome => ({ kind: 'reply', message: { t: 'error', message } });

/**
 * Applies one raw client message to the table on behalf of `who`. Never throws: bad input and rule
 * violations come back as an error reply, so a hostile client can only hurt itself. `emotes` throttles reactions.
 */
export function dispatch(
  table: Table,
  who: Attachment,
  data: string | ArrayBuffer,
  now: number,
  emotes: EmoteLimiter = new EmoteLimiter(),
): Outcome {
  try {
    if (typeof data !== 'string' || data.length > MAX_MESSAGE_LENGTH) throw new TableError('bad message');
    const msg = JSON.parse(data) as ClientMessage;
    if (typeof msg !== 'object' || msg === null) throw new TableError('bad message');
    switch (msg.t) {
      case 'join':
        table.join(who.playerId, typeof msg.name === 'string' && msg.name ? msg.name : who.name, now, msg.seat);
        break;
      case 'start':
        table.startGame(who.playerId, now);
        break;
      case 'action':
        table.act(who.playerId, msg.action, now);
        break;
      case 'rebuy':
        table.rebuy(who.playerId, now);
        break;
      case 'leave':
        table.leave(who.playerId, now);
        break;
      case 'settings':
        table.updateSettings(who.playerId, msg.settings, now);
        break;
      case 'kick':
        table.kick(who.playerId, msg.seat, now);
        break;
      case 'show':
        table.showCards(who.playerId, Array.isArray(msg.cards) ? msg.cards.filter((n) => Number.isInteger(n)) : []);
        break;
      case 'emote': {
        if (!isEmoteId(msg.id)) throw new TableError('unknown emote');
        const seat = table.seatOf(who.playerId);
        if (seat < 0) throw new TableError('sit down to send emotes');
        const verdict = emotes.allow(who.playerId, now);
        if (!verdict.ok) throw new TableError('slow down a little');
        return { kind: 'relay', message: { t: 'emote', seat, id: msg.id } };
      }
      case 'review':
        return { kind: 'reply', message: { t: 'review', data: table.reviewDataFor(who.playerId) } };
      case 'history':
        return { kind: 'reply', message: { t: 'history', hands: table.historyFor(who.playerId) } };
      default:
        throw new TableError('unknown message');
    }
    return { kind: 'changed' };
  } catch (e) {
    return error(e instanceof TableError ? e.message : 'invalid request');
  }
}
