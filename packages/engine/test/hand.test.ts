import { describe, expect, it } from 'vitest';
import {
  type Action,
  type Card,
  type HandState,
  IllegalActionError,
  applyAction,
  createHand,
  getLegalActions,
  newDeck,
  shuffle,
  visibleEvents,
} from '../src';

/** Build a deck so seat `i` gets holes[i]; dealing starts at the small blind. */
function deckFor(sb: number, holes: [Card, Card][], board: Card[]): Card[] {
  const n = holes.length;
  const d: Card[] = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) d.push(holes[(sb + k) % n]![r]!);
  d.push(...board);
  return [...d, ...newDeck().filter((c) => !d.includes(c))];
}

function play(state: HandState, actions: Action[]): HandState {
  return actions.reduce((s, a) => applyAction(s, a), state);
}
const check: Action = { type: 'check' };
const call: Action = { type: 'call' };
const fold: Action = { type: 'fold' };
const raise = (to: number): Action => ({ type: 'raise', to });
const sum = (s: HandState) => s.seats.reduce((t, x) => t + x.stack, 0);

describe('positions and betting order', () => {
  it('heads-up: button posts small blind and acts first preflop, last postflop', () => {
    const s = createHand({
      players: [
        { id: 'A', stack: 100 },
        { id: 'B', stack: 100 },
      ],
      button: 0,
      blinds: { small: 1, big: 2 },
    });
    expect(s.seats[0]!.bet).toBe(1);
    expect(s.seats[1]!.bet).toBe(2);
    expect(s.toAct).toBe(0);
    const flop = play(s, [call, check]);
    expect(flop.street).toBe('flop');
    expect(flop.toAct).toBe(1);
  });
  it('3 players: UTG is the button; blinds follow it', () => {
    const s = createHand({
      players: ['A', 'B', 'C'].map((id) => ({ id, stack: 100 })),
      button: 0,
      blinds: { small: 1, big: 2 },
    });
    expect(s.seats.map((x) => x.bet)).toEqual([0, 1, 2]);
    expect(s.toAct).toBe(0);
  });
});

describe('hand outcomes', () => {
  it('heads-up showdown awards the pot to the best hand', () => {
    const deck = deckFor(
      0,
      [
        ['As', 'Ad'],
        ['Kh', 'Kd'],
      ],
      ['2c', '7d', '9h', 'Jc', '3s'],
    );
    const s = play(
      createHand({
        players: [
          { id: 'A', stack: 100 },
          { id: 'B', stack: 100 },
        ],
        button: 0,
        blinds: { small: 1, big: 2 },
        deck,
      }),
      [call, check, check, check, check, check, check, check],
    );
    expect(s.street).toBe('complete');
    expect(s.result!.showdown).toBe(true);
    expect(s.seats.map((x) => x.stack)).toEqual([102, 98]);
  });
  it('folding to a raise ends the hand and returns the uncalled bet', () => {
    const s = play(
      createHand({
        players: [
          { id: 'A', stack: 100 },
          { id: 'B', stack: 100 },
        ],
        button: 0,
        blinds: { small: 1, big: 2 },
      }),
      [raise(50), fold],
    );
    expect(s.result!.showdown).toBe(false);
    expect(s.seats.map((x) => x.stack)).toEqual([102, 98]);
  });
  it('builds side pots and pays them to the right winners', () => {
    // B (short stack) has aces, A kings, C queens.
    const deck = deckFor(
      1,
      [
        ['Kh', 'Kd'],
        ['As', 'Ad'],
        ['Qh', 'Qd'],
      ],
      ['2c', '3d', '7h', '8c', '9s'],
    );
    const s = play(
      createHand({
        players: [
          { id: 'A', stack: 100 },
          { id: 'B', stack: 50 },
          { id: 'C', stack: 200 },
        ],
        button: 0,
        blinds: { small: 1, big: 2 },
        deck,
      }),
      [raise(100), call, call],
    );
    expect(s.street).toBe('complete');
    expect(s.result!.pots.map((p) => p.amount)).toEqual([150, 100]);
    expect(s.seats.map((x) => x.stack)).toEqual([100, 150, 100]);
  });
  it('splits a pot and gives the odd chip to the winner left of the button', () => {
    const board: Card[] = ['As', 'Ks', 'Qs', 'Js', 'Ts'];
    const deck = deckFor(
      1,
      [
        ['2c', '3d'],
        ['6c', '7d'],
        ['4c', '5d'],
      ],
      board,
    );
    const s = play(
      createHand({
        players: ['A', 'B', 'C'].map((id) => ({ id, stack: 100 })),
        button: 0,
        blinds: { small: 1, big: 2 },
        deck,
      }),
      [call, fold, check, check, check, check, check, check, check],
    );
    expect(s.seats.map((x) => x.stack)).toEqual([100, 99, 101]);
  });
});

describe('legality', () => {
  const base = () =>
    createHand({
      players: [
        { id: 'A', stack: 100 },
        { id: 'B', stack: 100 },
      ],
      button: 0,
      blinds: { small: 1, big: 2 },
    });
  it('rejects illegal actions', () => {
    expect(() => applyAction(base(), check)).toThrow(IllegalActionError);
    expect(() => applyAction(base(), raise(3))).toThrow(IllegalActionError); // below min raise (4)
    expect(() => applyAction(base(), raise(101))).toThrow(IllegalActionError);
    const done = play(base(), [fold]);
    expect(() => applyAction(done, check)).toThrow(IllegalActionError);
  });
  it('min raise follows the last raise size', () => {
    const s = play(base(), [raise(6)]); // raise of 4 over the big blind
    expect(getLegalActions(s)!.minRaiseTo).toBe(10);
  });
  it('a short all-in does not reopen betting for players who already acted', () => {
    const s = play(
      createHand({
        players: [
          { id: 'A', stack: 200 },
          { id: 'B', stack: 200 },
          { id: 'C', stack: 14 },
        ],
        button: 0,
        blinds: { small: 1, big: 2 },
      }),
      [raise(10), call, raise(14)],
    );
    const legal = getLegalActions(s)!;
    expect(legal.seat).toBe(0);
    expect(legal.canRaise).toBe(false);
    expect(legal.callAmount).toBe(4);
  });
});

describe('information hiding', () => {
  it("visibleEvents exposes only the seat's own hole cards", () => {
    const s = createHand({
      players: ['A', 'B', 'C'].map((id) => ({ id, stack: 100 })),
      button: 0,
      blinds: { small: 1, big: 2 },
    });
    const holes = visibleEvents(s, 1).filter((e) => e.type === 'deal-hole');
    expect(holes).toHaveLength(1);
    expect(holes[0]).toMatchObject({ seat: 1 });
  });
});

describe('random play invariants', () => {
  function rng(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  it('conserves chips and always terminates', () => {
    const r = rng(42);
    const int = (max: number) => Math.floor(r() * max);
    for (let h = 0; h < 600; h++) {
      const n = 2 + (h % 9);
      const players = Array.from({ length: n }, (_, i) => ({ id: `P${i}`, stack: 1 + int(300) }));
      let s = createHand({ players, button: h % n, blinds: { small: 1, big: 2 }, deck: shuffle(newDeck(), int) });
      const total = sum(s) + s.seats.reduce((t, x) => t + x.totalBet, 0);
      for (let steps = 0; s.toAct !== null; steps++) {
        expect(steps).toBeLessThan(500);
        const l = getLegalActions(s)!;
        const roll = r();
        let a: Action;
        if (l.canRaise && roll < 0.3)
          a = raise(r() < 0.3 ? l.maxRaiseTo : l.minRaiseTo + int(l.maxRaiseTo - l.minRaiseTo + 1));
        else if (roll < 0.4) a = fold;
        else a = l.canCheck ? check : call;
        s = applyAction(s, a);
      }
      expect(s.street).toBe('complete');
      expect(sum(s)).toBe(total);
      for (const x of s.seats) expect(x.stack).toBeGreaterThanOrEqual(0);
    }
  });
});
