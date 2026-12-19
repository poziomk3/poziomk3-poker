import { describe, expect, it } from 'vitest';
import { Table, TableError, type TableSettings } from '../src';

const settings: TableSettings = {
  maxSeats: 6, startingStack: 100, blinds: { small: 1, big: 2 }, turnSeconds: 20, rebuys: { mode: 'limited', max: 2 },
};
const make = (over: Partial<TableSettings> = {}) =>
  Table.create({ id: 't1', hostId: 'host', hostName: 'Host', settings: { ...settings, ...over } });
const total = (t: Table) => t.state.seats.reduce((s, x) => s + (x?.stack ?? 0), 0);

describe('lobby', () => {
  it('only the host starts, and needs two players', () => {
    const t = make();
    expect(() => t.startGame('host', 0)).toThrow(TableError);
    t.join('g1', 'Guest', 0);
    expect(() => t.startGame('g1', 0)).toThrow(/host/);
    t.startGame('host', 0);
    expect(t.viewFor('host').phase).toBe('hand');
  });
  it('rejects invalid settings and full tables', () => {
    expect(() => make({ turnSeconds: 1 })).toThrow(TableError);
    expect(() => make({ startingStack: 3 })).toThrow(TableError);
    const t = make({ maxSeats: 2 });
    t.join('a', 'A', 0);
    expect(() => t.join('b', 'B', 0)).toThrow(/full/);
  });
  it('rejoining keeps the seat and stack', () => {
    const t = make();
    t.join('g1', 'Guest', 0);
    const i = t.seatOf('g1');
    t.setConnected('g1', false);
    t.join('g1', 'Guest', 5);
    expect(t.seatOf('g1')).toBe(i);
    expect(t.state.seats[i]!.connected).toBe(true);
  });
});

describe('hidden information', () => {
  it('shows a player only their own cards until showdown', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    t.startGame('host', 0);
    const v = t.viewFor('g1');
    const mine = v.seats.find((s) => s?.playerId === 'g1')!;
    const others = v.seats.filter((s) => s && s.playerId !== 'g1');
    expect(mine.cards).toHaveLength(2);
    for (const o of others) {
      expect(o!.cards).toBeNull();
      expect(o!.hasCards).toBe(true);
    }
    for (const s of t.viewFor(null).seats) if (s) expect(s.cards).toBeNull();
    expect(JSON.stringify(t.viewFor('g1'))).not.toContain(t.state.hand!.seats[t.state.handSeats.findIndex((h) => h.playerId === 'g2')]!.hole[0]);
  });
  it('only exposes legal actions to the player to act', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    const actor = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
    const other = actor === 'host' ? 'g1' : 'host';
    expect(t.viewFor(actor).legal).not.toBeNull();
    expect(t.viewFor(other).legal).toBeNull();
    expect(() => t.act(other, { type: 'fold' }, 0)).toThrow(/turn/);
  });
});

describe('flow', () => {
  it('times out to check/fold and starts the next hand after a delay', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    expect(t.tick(10_000)).toBe(false);
    expect(t.tick(20_000)).toBe(true); // first actor folds heads-up
    expect(t.viewFor('host').phase).toBe('between-hands');
    expect(total(t)).toBe(200);
    expect(t.tick(20_001)).toBe(false);
    expect(t.tick(t.nextWakeup()!)).toBe(true);
    expect(t.state.handNumber).toBe(2);
  });
  it('moves the button each hand', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    t.startGame('host', 0);
    const first = t.state.button;
    while (t.state.hand!.street !== 'complete')
      t.act(t.state.handSeats[t.state.hand!.toAct!]!.playerId, { type: 'fold' }, 0);
    t.tick(t.nextWakeup()!);
    expect(t.state.handNumber).toBe(2);
    expect(t.state.button).not.toBe(first);
  });
  it('a player who leaves mid-hand is folded on their turn and removed', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    const actor = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
    t.leave(actor, 0);
    expect(t.state.hand!.street).toBe('complete');
    expect(t.seatOf(actor)).toBe(-1);
    expect(total(t)).toBe(101); // the leaver's chips leave with them; SB folded one chip
  });
  it('host moves to another player when the host leaves', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.leave('host', 0);
    expect(t.state.hostId).toBe('g1');
  });
});

describe('presentation data', () => {
  it('exposes last actions and showdown hand names without leaking before showdown', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    const first = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
    t.act(first, { type: 'raise', to: 6 }, 0);
    const seat = t.viewFor(null).seats.find((s) => s?.playerId === first)!;
    expect(seat.lastAction).toMatchObject({ action: 'raise', to: 6 });
    expect(seat.handName).toBeNull();
    // Check down to a showdown.
    while (t.state.hand!.street !== 'complete') {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      const l = t.viewFor(who).legal!;
      t.act(who, l.canCheck ? { type: 'check' } : { type: 'call' }, 0);
    }
    const names = t.viewFor(null).seats.filter(Boolean).map((s) => s!.handName);
    expect(names.every((n) => typeof n === 'string')).toBe(true);
  });
});

describe('all-in runout', () => {
  it('reveals the board street by street and withholds the result until the end', () => {
    const t = make({ rebuys: { mode: 'off' } });
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    const shove = () => {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      const l = t.viewFor(who).legal!;
      t.act(who, l.canRaise ? { type: 'raise', to: l.maxRaiseTo } : { type: 'call' }, 0);
    };
    shove();
    shove(); // call
    const v0 = t.viewFor('host');
    expect(v0.phase).toBe('hand');
    expect(v0.board).toHaveLength(0);
    expect(v0.result).toBeNull();
    expect(v0.pot).toBe(200);
    expect(v0.seats.filter(Boolean).every((x) => x!.stack === 0 && x!.cards !== null)).toBe(true);
    const lens: number[] = [];
    let now = 0;
    for (let i = 0; i < 6 && t.state.runout; i++) {
      now = t.nextWakeup()!;
      expect(t.tick(now)).toBe(true);
      lens.push(t.viewFor('host').board.length);
      if (t.state.runout) expect(t.viewFor('host').result).toBeNull();
    }
    expect(lens.slice(0, 3)).toEqual([3, 4, 5]);
    const done = t.viewFor('host');
    expect(done.result).not.toBeNull();
    expect(done.board).toHaveLength(5);
    expect(done.phase).toBe('between-hands');
    expect(total(t)).toBe(200);
    expect(() => t.rebuy('host', now)).toThrow();
  });
});

describe('rebuys', () => {
  function bustOne(t: Table) {
    // First actor goes all-in, the other calls; loop until someone is at 0.
    for (let i = 0; i < 50 && !t.state.seats.some((s) => s && s.stack === 0); i++) {
      const hand = t.state.hand!;
      if (hand.street === 'complete') {
        t.tick(t.nextWakeup()!);
        continue;
      }
      const who = t.state.handSeats[hand.toAct!]!.playerId;
      const legal = t.viewFor(who).legal!;
      t.act(who, legal.canRaise ? { type: 'raise', to: legal.maxRaiseTo } : { type: 'call' }, 0);
    }
  }
  it('respects the rebuy rule and refills to the starting stack', () => {
    const t = make({ rebuys: { mode: 'limited', max: 1 } });
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    expect(() => t.rebuy('g1', 0)).toThrow(); // in a hand / stack full
    bustOne(t);
    while (t.state.runout) t.tick(t.nextWakeup()!); // let any all-in runout finish first
    const broke = t.state.seats.find((s) => s && s.stack === 0)!;
    t.rebuy(broke.playerId, 0);
    expect(broke.stack).toBe(100);
    expect(() => t.rebuy(broke.playerId, 0)).toThrow();
  });
  it('is rejected when rebuys are off', () => {
    const t = make({ rebuys: { mode: 'off' } });
    expect(() => t.rebuy('host', 0)).toThrow(/disabled/);
  });
});

describe('long random session', () => {
  it('conserves chips with refills disabled', () => {
    let seed = 7;
    const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const int = (m: number) => Math.floor(r() * m);
    const t = Table.create({ id: 'x', hostId: 'p0', hostName: 'P0', settings: { ...settings, rebuys: { mode: 'off' } }, randomInt: int });
    for (let i = 1; i < 5; i++) t.join(`p${i}`, `P${i}`, 0);
    t.startGame('p0', 0);
    let now = 0;
    for (let step = 0; step < 3000; step++) {
      const hand = t.state.hand;
      if (!hand) break;
      if (hand.street === 'complete') {
        now = t.nextWakeup() ?? now;
        t.tick(now);
        continue;
      }
      const who = t.state.handSeats[hand.toAct!]!.playerId;
      const l = t.viewFor(who).legal!;
      const roll = r();
      if (l.canRaise && roll < 0.3) t.act(who, { type: 'raise', to: l.minRaiseTo + int(l.maxRaiseTo - l.minRaiseTo + 1) }, now);
      else if (roll < 0.4) t.act(who, { type: 'fold' }, now);
      else t.act(who, l.canCheck ? { type: 'check' } : { type: 'call' }, now);
      const inPlay = t.state.hand!.street === 'complete' ? 0 : t.state.hand!.seats.reduce((s, x) => s + x.totalBet, 0);
      const stacks = t.state.hand!.seats.reduce((s, x) => s + x.stack, 0);
      expect(stacks + inPlay).toBe(500);
    }
    expect(total(t) === 500 || t.state.hand === null).toBe(true);
  });
});
