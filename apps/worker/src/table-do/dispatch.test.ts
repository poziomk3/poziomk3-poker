import { describe, expect, it } from 'vitest';
import { Table, type TableSettings } from '@poker/table';
import { type Attachment, dispatch } from './dispatch';

const settings: TableSettings = {
  maxSeats: 6,
  startingStack: 1000,
  blinds: { small: 10, big: 20 },
  turnSeconds: 30,
  rebuys: { mode: 'off' },
};
const alice: Attachment = { playerId: 'p-alice', name: 'Alice' };
const bob: Attachment = { playerId: 'p-bob', name: 'Bob' };
const NOW = 1_000_000;

const newTable = () => Table.create({ id: 'ABCDEF', hostId: alice.playerId, hostName: 'Alice', settings });
const send = (table: Table, who: Attachment, msg: unknown, now = NOW) => dispatch(table, who, JSON.stringify(msg), now);
const errorOf = (o: ReturnType<typeof dispatch>) =>
  o.kind === 'reply' && o.message.t === 'error' ? o.message.message : null;

describe('dispatch', () => {
  it('applies a valid message and reports that the table changed', () => {
    const table = newTable();
    expect(send(table, bob, { t: 'join', name: 'Bobby' })).toEqual({ kind: 'changed' });
    expect(table.viewFor(bob.playerId).seats.some((s) => s?.name === 'Bobby')).toBe(true);
  });

  it('uses the authenticated name when the join message has none', () => {
    const table = newTable();
    send(table, bob, { t: 'join', name: '' });
    expect(table.viewFor(bob.playerId).seats.some((s) => s?.name === 'Bob')).toBe(true);
  });

  it('answers a rule violation with an error to the sender only', () => {
    const table = newTable();
    send(table, bob, { t: 'join', name: 'Bob' });
    const out = send(table, bob, { t: 'start' }); // only the host may start
    expect(out.kind).toBe('reply');
    expect(errorOf(out)).toMatch(/host/i);
  });

  it('lets only the host start, and only with two players', () => {
    const table = newTable();
    expect(errorOf(send(table, alice, { t: 'start' }))).toBeTruthy();
    send(table, bob, { t: 'join', name: 'Bob' });
    expect(send(table, alice, { t: 'start' })).toEqual({ kind: 'changed' });
    expect(table.viewFor(alice.playerId).phase).toBe('hand');
  });

  it.each([
    ['not json', 'invalid request'],
    ['null', 'bad message'],
    ['42', 'bad message'],
    [JSON.stringify({ t: 'dance' }), 'unknown message'],
    [JSON.stringify({}), 'unknown message'],
    ['x'.repeat(2001), 'bad message'],
  ])('rejects %j', (raw, message) => {
    expect(errorOf(dispatch(newTable(), alice, raw, NOW))).toBe(message);
  });

  it('rejects binary frames', () => {
    expect(errorOf(dispatch(newTable(), alice, new ArrayBuffer(4), NOW))).toBe('bad message');
  });

  it('cannot be crashed by a malformed action', () => {
    const table = newTable();
    send(table, bob, { t: 'join', name: 'Bob' });
    send(table, alice, { t: 'start' });
    for (const bad of [
      { t: 'action' },
      { t: 'action', action: null },
      { t: 'action', action: { type: 'raise', to: 'lots' } },
      { t: 'kick', seat: 'x' },
    ]) {
      expect(send(table, alice, bad).kind).toBe('reply');
    }
  });

  it('serves history and review privately without changing the table', () => {
    const table = newTable();
    expect(send(table, alice, { t: 'history' })).toEqual({ kind: 'reply', message: { t: 'history', hands: [] } });
    expect(send(table, alice, { t: 'review' })).toEqual({ kind: 'reply', message: { t: 'review', data: null } });
  });

  it('never throws on odd card indexes when showing cards', () => {
    const table = newTable();
    for (const cards of [['a', 1.5, null], 'not an array', undefined, [0, 1]]) {
      expect(() => send(table, alice, { t: 'show', cards })).not.toThrow();
    }
  });
});
