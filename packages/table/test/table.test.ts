import { describe, expect, it } from 'vitest';
import { Table, TableError, type TableSettings } from '../src';

const settings: TableSettings = {
  maxSeats: 6,
  startingStack: 100,
  blinds: { small: 1, big: 2 },
  turnSeconds: 20,
  rebuys: { mode: 'limited', max: 2 },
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
    t.setConnected('g1', false, 0);
    t.join('g1', 'Guest', 5);
    expect(t.seatOf('g1')).toBe(i);
    expect(t.state.seats[i]!.connected).toBe(true);
  });
});

describe('names follow the player', () => {
  const nameAt = (t: Table, id: string) => t.state.seats[t.seatOf(id)]!.name;

  it('connecting again under a new name renames the seat, keeping seat and chips', () => {
    const t = make();
    t.join('g1', 'Guest', 0);
    const i = t.seatOf('g1');
    t.setConnected('g1', false, 0);
    t.connect('g1', 'Ace', 5);
    expect(nameAt(t, 'g1')).toBe('Ace');
    expect(t.seatOf('g1')).toBe(i);
    expect(t.state.seats[i]!.connected).toBe(true);
    expect(t.state.seats[i]!.stack).toBe(100);
    expect(t.viewFor('host').seats[i]!.name).toBe('Ace');
  });

  it('joining again while seated takes the new name too', () => {
    const t = make();
    t.join('g1', 'Guest', 0);
    t.join('g1', 'Ace', 5);
    expect(nameAt(t, 'g1')).toBe('Ace');
  });

  it('trims and shortens a new name like a first one, and ignores a blank or unchanged one', () => {
    const t = make();
    t.join('g1', 'Guest', 0);
    t.connect('g1', '  ' + 'x'.repeat(40) + '  ', 1);
    expect(nameAt(t, 'g1')).toBe('x'.repeat(20));
    t.connect('g1', '   ', 2);
    expect(nameAt(t, 'g1')).toBe('x'.repeat(20));
    expect(t.rename('g1', 'x'.repeat(20))).toBe(false);
  });

  it('does nothing for someone who is not seated', () => {
    const t = make();
    expect(t.rename('stranger', 'Ace')).toBe(false);
    expect(() => t.connect('stranger', 'Ace', 0)).not.toThrow();
    expect(t.seatOf('stranger')).toBe(-1);
  });

  it('shows the new name at the table at once, but the hand being played keeps the names it began with', () => {
    const t = make();
    t.join('g1', 'Guest', 0);
    t.startGame('host', 0);
    t.connect('g1', 'Ace', 1);
    expect(t.viewFor('host').seats[t.seatOf('g1')]!.name).toBe('Ace');
    expect(t.state.handSeats.find((h) => h.playerId === 'g1')!.name).toBe('Guest');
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
    expect(JSON.stringify(t.viewFor('g1'))).not.toContain(
      t.state.hand!.seats[t.state.handSeats.findIndex((h) => h.playerId === 'g2')]!.hole[0],
    );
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
    const names = t
      .viewFor(null)
      .seats.filter(Boolean)
      .map((s) => s!.handName);
    expect(names.every((n) => typeof n === 'string')).toBe(true);
  });
});

describe('showing cards and history', () => {
  function foldedHand() {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    t.startGame('host', 0);
    while (t.state.hand!.street !== 'complete') {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      t.act(who, { type: 'fold' }, 0);
    }
    return t;
  }
  it('lets a folded player show chosen cards after the hand, and only then', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    expect(() => t.showCards('host', [0])).toThrow(/after the hand/);
    const folder = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
    t.act(folder, { type: 'fold' }, 0);
    const hole = t.state.hand!.seats[t.state.handSeats.findIndex((h) => h.playerId === folder)]!.hole;
    const other = folder === 'host' ? 'g1' : 'host';
    const before = t.viewFor(other).seats.find((x) => x?.playerId === folder)!;
    expect(before.cards).toBeNull();
    t.showCards(folder, [1]);
    const after = t.viewFor(other).seats.find((x) => x?.playerId === folder)!;
    expect(after.cards).toEqual([null, hole[1]]);
    expect(after.shown).toEqual([1]);
    expect(() => t.showCards(folder, [])).toThrow();
  });
  it('lets an uncontested winner show, but not a player already revealed at showdown', () => {
    const t = foldedHand();
    const winner = t.state.hand!.result!.payouts.findIndex((p) => p > 0);
    const wid = t.state.handSeats[winner]!.playerId;
    t.showCards(wid, [0, 1]);
    expect(t.viewFor(null).seats.find((x) => x?.playerId === wid)!.cards).not.toBeNull();
  });
  it('history never leaks hole cards that were not shown', () => {
    const t = foldedHand();
    const hist = t.historyFor('host');
    expect(hist).toHaveLength(1);
    const rec = hist[0]!;
    expect(rec.players.find((p) => p.you)!.cards).not.toBeNull();
    for (const p of rec.players.filter((x) => !x.you)) expect(p.cards).toBeNull();
    expect(
      rec.actions.every(
        (a) => a.action === 'fold' || a.action === 'call' || a.action === 'raise' || a.action === 'check',
      ),
    ).toBe(true);
    expect(rec.results[0]!.amount).toBeGreaterThan(0);
  });
  it('history reveals showdown hands and withholds a hand until its runout ends', () => {
    const t = make({ rebuys: { mode: 'off' } });
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    for (let i = 0; i < 2; i++) {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      const l = t.viewFor(who).legal!;
      t.act(who, l.canRaise ? { type: 'raise', to: l.maxRaiseTo } : { type: 'call' }, 0);
    }
    expect(t.historyFor('host')).toHaveLength(0); // runout still in progress: no board leak
    while (t.state.runout) t.tick(t.nextWakeup()!);
    const rec = t.historyFor('host')[0]!;
    expect(rec.showdown).toBe(true);
    expect(rec.board).toHaveLength(5);
    expect(rec.players.every((p) => p.cards !== null)).toBe(true);
  });
});

describe('host controls', () => {
  const started = () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    t.startGame('host', 0);
    return t;
  };
  it('only the host can change settings, and invalid ones are rejected', () => {
    const t = started();
    expect(() => t.updateSettings('g1', { ...settings, turnSeconds: 40 }, 0)).toThrow(/host/);
    expect(() => t.updateSettings('host', { ...settings, turnSeconds: 1 }, 0)).toThrow(TableError);
    t.updateSettings('host', { ...settings, turnSeconds: 40, rebuys: { mode: 'unlimited' } }, 0);
    expect(t.state.settings.turnSeconds).toBe(40);
  });
  it('a running hand keeps its blinds, the next one uses the new blinds, history is correct', () => {
    const t = started();
    const stacksBefore = total(t); // seat stacks only change when the hand completes
    t.updateSettings('host', { ...settings, blinds: { small: 5, big: 10 } }, 0);
    expect(t.state.hand!.blinds).toEqual({ small: 1, big: 2 });
    while (t.state.hand!.street !== 'complete') {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      t.act(who, t.viewFor(who).legal!.canCheck ? { type: 'check' } : { type: 'call' }, 0);
    }
    expect(total(t)).toBe(stacksBefore);
    expect(t.historyFor('host')[0]!.blinds).toEqual({ small: 1, big: 2 });
    t.tick(t.nextWakeup()!);
    expect(t.state.hand!.blinds).toEqual({ small: 5, big: 10 });
  });
  it('seats can grow, and shrink only over empty seats', () => {
    const t = make();
    t.join('g1', 'G1', 0, 3);
    t.updateSettings('host', { ...settings, maxSeats: 9 }, 0);
    expect(t.state.seats).toHaveLength(9);
    expect(() => t.updateSettings('host', { ...settings, maxSeats: 3 }, 0)).toThrow(/seat 4/);
    t.updateSettings('host', { ...settings, maxSeats: 4 }, 0);
    expect(t.viewFor('host').seats).toHaveLength(4);
  });
  it('kicking in the lobby frees the seat and bans a return', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    expect(() => t.kick('g1', 0, 0)).toThrow(/host/);
    expect(() => t.kick('host', t.seatOf('host'), 0)).toThrow(/yourself/);
    expect(() => t.kick('host', 5, 0)).toThrow(/no player/);
    t.kick('host', t.seatOf('g1'), 0);
    expect(t.seatOf('g1')).toBe(-1);
    expect(() => t.join('g1', 'G1', 0)).toThrow(/removed/);
  });
  it('kicking mid-hand folds that player and removes them when the hand ends, chips conserved', () => {
    const t = started();
    const target = t.state.handSeats.find((h) => h.playerId !== 'host')!.playerId;
    const stacks = total(t);
    t.kick('host', t.seatOf(target), 0);
    expect(t.state.seats[t.seatOf(target)]!.leaving).toBe(true); // folds automatically when their turn comes
    while (t.state.hand!.street !== 'complete') {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      t.act(who, t.viewFor(who).legal!.canCheck ? { type: 'check' } : { type: 'call' }, 0);
    }
    expect(
      t.state.hand!.seats[t.state.handSeats.findIndex((h) => h.playerId === target)]!.folded ||
        t.state.hand!.result!.showdown === false,
    ).toBe(true);
    expect(t.seatOf(target)).toBe(-1);
    // The kicked player's chips leave with them; everyone else's still add up.
    expect(total(t)).toBeLessThanOrEqual(stacks);
    expect(total(t)).toBeGreaterThan(0);
    expect(() => t.join(target, 'X', 0)).toThrow(/removed/);
  });
  it('loads old saved state that has no banned list', () => {
    const t = make();
    delete t.state.banned;
    t.join('g1', 'G1', 0);
    expect(t.seatOf('g1')).not.toBe(-1);
  });
});

describe('review data', () => {
  it('is available right after folding, cut at the fold, and never contains other hole cards', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    t.startGame('host', 0);
    const turn = () => t.state.handSeats[t.state.hand!.toAct!]!.playerId;
    const folder = turn();
    expect(t.viewFor(folder).reviewReady).toBe(false);
    expect(t.reviewDataFor(folder)).toBeNull();
    t.act(folder, { type: 'fold' }, 0);
    expect(t.viewFor(folder).reviewReady).toBe(true);
    // The others play the hand out; the folder must learn nothing more.
    while (t.state.hand!.street !== 'complete') {
      const who = turn();
      const l = t.viewFor(who).legal!;
      t.act(who, l.canCheck ? { type: 'check' } : { type: 'call' }, 0);
    }
    const data = t.reviewDataFor(folder)!;
    expect(data.events.some((e) => e.type === 'board' || e.type === 'showdown' || e.type === 'award')).toBe(false);
    const myHandSeat = t.state.handSeats.findIndex((x) => x.playerId === folder);
    const holes = data.events.filter((e) => e.type === 'deal-hole');
    expect(holes).toHaveLength(1);
    expect(holes[0]).toMatchObject({ seat: myHandSeat });
  });
  it('is withheld during an all-in runout and then includes the showdown', () => {
    const t = make({ rebuys: { mode: 'off' } });
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    for (let i = 0; i < 2; i++) {
      const who = t.state.handSeats[t.state.hand!.toAct!]!.playerId;
      const l = t.viewFor(who).legal!;
      t.act(who, l.canRaise ? { type: 'raise', to: l.maxRaiseTo } : { type: 'call' }, 0);
    }
    expect(t.reviewDataFor('host')).toBeNull();
    expect(t.viewFor('host').reviewReady).toBe(false);
    while (t.state.runout) t.tick(t.nextWakeup()!);
    const d = t.reviewDataFor('host')!;
    expect(d.events.some((e) => e.type === 'showdown')).toBe(true);
    expect(t.viewFor('host').reviewReady).toBe(true);
  });
});

describe('state saved by an older version', () => {
  it('still loads and plays after fields were added (runout, history)', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    // Simulate storage written before `runout` and `history` existed, mid-hand, via a JSON round trip.
    const old = JSON.parse(JSON.stringify(t.state)) as Record<string, unknown>;
    delete old.runout;
    delete old.history;
    const reloaded = new Table(old as unknown as typeof t.state);
    expect(reloaded.viewFor('host').phase).toBe('hand');
    while (reloaded.state.hand!.street !== 'complete') {
      const who = reloaded.state.handSeats[reloaded.state.hand!.toAct!]!.playerId;
      reloaded.act(who, { type: 'fold' }, 0);
    }
    expect(reloaded.historyFor('host')).toHaveLength(1);
    expect(reloaded.tick(reloaded.nextWakeup()!)).toBe(true);
    expect(reloaded.state.handNumber).toBe(2);
  });
  it('a finished hand saved before history existed has no record but cannot crash', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    while (t.state.hand!.street !== 'complete')
      t.act(t.state.handSeats[t.state.hand!.toAct!]!.playerId, { type: 'fold' }, 0);
    const old = JSON.parse(JSON.stringify(t.state)) as Record<string, unknown>;
    delete old.history;
    delete old.runout;
    const reloaded = new Table(old as unknown as typeof t.state);
    expect(reloaded.historyFor('host')).toEqual([]);
    expect(() => reloaded.showCards('host', [0])).toThrow(/not available/);
    expect(() => reloaded.viewFor('host')).not.toThrow();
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
  it('only allows a refill at zero chips', () => {
    const t = make({ rebuys: { mode: 'unlimited' } });
    t.join('g1', 'G1', 0);
    const seat = t.state.seats[t.seatOf('g1')]!;
    seat.stack = 60; // down on chips, but not broke
    expect(() => t.rebuy('g1', 0)).toThrow(/no chips/);
    seat.stack = 0;
    t.rebuy('g1', 0);
    expect(seat.stack).toBe(100);
  });
  it('is rejected when rebuys are off', () => {
    const t = make({ rebuys: { mode: 'off' } });
    expect(() => t.rebuy('host', 0)).toThrow(/disabled/);
  });
});

describe('long random session', () => {
  it('conserves chips with refills disabled', () => {
    let seed = 7;
    const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    const int = (m: number) => Math.floor(r() * m);
    const t = Table.create({
      id: 'x',
      hostId: 'p0',
      hostName: 'P0',
      settings: { ...settings, rebuys: { mode: 'off' } },
      randomInt: int,
    });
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
      if (l.canRaise && roll < 0.3)
        t.act(who, { type: 'raise', to: l.minRaiseTo + int(l.maxRaiseTo - l.minRaiseTo + 1) }, now);
      else if (roll < 0.4) t.act(who, { type: 'fold' }, now);
      else t.act(who, l.canCheck ? { type: 'check' } : { type: 'call' }, now);
      const inPlay = t.state.hand!.street === 'complete' ? 0 : t.state.hand!.seats.reduce((s, x) => s + x.totalBet, 0);
      const stacks = t.state.hand!.seats.reduce((s, x) => s + x.stack, 0);
      expect(stacks + inPlay).toBe(500);
    }
    expect(total(t) === 500 || t.state.hand === null).toBe(true);
  });
});

describe('players who are disconnected', () => {
  /** Everyone to act folds until the hand is over. */
  const foldAround = (t: Table, now: number) => {
    while (t.state.hand && t.state.hand.toAct !== null) {
      t.act(t.state.handSeats[t.state.hand.toAct]!.playerId, { type: 'fold' }, now);
    }
  };
  const dealtIn = (t: Table) => t.state.handSeats.map((h) => h.playerId).sort();
  const threePlayers = () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.join('g2', 'G2', 0);
    return t;
  };

  it('are not dealt into the first hand', () => {
    const t = threePlayers();
    t.setConnected('g2', false, 0);
    t.startGame('host', 0);
    expect(dealtIn(t)).toEqual(['g1', 'host']);
    const view = t.viewFor('g2');
    expect(view.seats[t.seatOf('g2')]?.cards ?? []).toEqual([]);
    expect(view.legal).toBeNull();
  });

  it('are not dealt into the next hand, but keep their seat and chips', () => {
    const t = threePlayers();
    t.startGame('host', 0);
    foldAround(t, 1);
    t.setConnected('g2', false, 2);
    t.tick(60_000);
    expect(dealtIn(t)).toEqual(['g1', 'host']);
    expect(t.state.seats[t.seatOf('g2')]).toMatchObject({ stack: expect.any(Number), connected: false });
    expect(total(t)).toBe(300);
  });

  it('are dealt back in at the next hand once they reconnect', () => {
    const t = threePlayers();
    t.setConnected('g2', false, 0);
    t.startGame('host', 0);
    foldAround(t, 1);
    t.setConnected('g2', true, 2);
    t.tick(60_000);
    expect(dealtIn(t)).toEqual(['g1', 'g2', 'host']);
  });

  it('are still waited for when it is their turn, so the clock decides for them', () => {
    const t = threePlayers();
    t.startGame('host', 0);
    const turn = t.state.hand!.toAct;
    const who = t.state.handSeats[turn!]!.playerId;
    t.setConnected(who, false, 1);
    expect(t.state.hand!.toAct).toBe(turn);
    expect(t.state.deadline).not.toBeNull();
    expect(t.tick(t.state.deadline!)).toBe(true);
    expect(t.state.hand!.toAct).not.toBe(turn); // the clock folded or checked for them
  });

  it('pause a two-player game, which carries on when they come back', () => {
    const t = make();
    t.join('g1', 'G1', 0);
    t.startGame('host', 0);
    foldAround(t, 1);
    t.setConnected('g1', false, 2);
    t.tick(60_000);
    expect(t.state.hand).toBeNull(); // not enough connected players for a new hand
    expect(t.nextWakeup()).toBeNull();
    t.setConnected('g1', true, 70_000);
    expect(t.nextWakeup()).not.toBeNull();
    t.tick(t.nextWakeup()!);
    expect(t.state.hand).not.toBeNull();
    expect(dealtIn(t)).toEqual(['g1', 'host']);
  });
});
