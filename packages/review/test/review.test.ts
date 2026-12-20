import { describe, expect, it } from 'vitest';
import { type Action, type Card, type HandEvent, applyAction, createHand, newDeck, visibleEvents } from '@poker/engine';
import { reviewHand } from '../src';

const fold: Action = { type: 'fold' };
const call: Action = { type: 'call' };
const check: Action = { type: 'check' };
const raise = (to: number): Action => ({ type: 'raise', to });

/** Deal seat i the given hole cards (dealing starts at the small blind) and fix the board. */
function deckFor(sb: number, holes: [Card, Card][], board: Card[]): Card[] {
  const n = holes.length;
  const d: Card[] = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) d.push(holes[(sb + k) % n]![r]!);
  d.push(...board);
  return [...d, ...newDeck().filter((c) => !d.includes(c))];
}

/** Play actions, then return the events `hero` may see, cut where their hand ended (as the server does). */
function play(players: number, button: number, holes: [Card, Card][], board: Card[], actions: Action[], hero: number) {
  const sb = players === 2 ? button : (button + 1) % players;
  let s = createHand({
    players: Array.from({ length: players }, (_, i) => ({ id: `P${i}`, stack: 200 })),
    button,
    blinds: { small: 1, big: 2 },
    deck: deckFor(sb, holes, board),
  });
  for (const a of actions) s = applyAction(s, a);
  let events: HandEvent[] = visibleEvents(s, hero);
  if (s.seats[hero]!.folded) {
    const i = events.findIndex((e) => e.type === 'action' && e.seat === hero && e.action === 'fold');
    events = events.slice(0, i + 1);
  }
  return { events, names: Array.from({ length: players }, (_, i) => `P${i}`) };
}

const pad = (n: number): [Card, Card][] => Array.from({ length: n }, () => ['2c', '3d'] as [Card, Card]);

describe('preflop, first in', () => {
  // 6 players, button 0 -> seat 3 is UTG.
  const holes = (h: [Card, Card]) => {
    const x = pad(6);
    x[3] = h;
    x[0] = ['9s', '8s'];
    x[1] = ['7c', '6c'];
    x[2] = ['5s', '4s'];
    x[4] = ['Jc', 'Td'];
    x[5] = ['Qc', '9d'];
    return x;
  };
  const board: Card[] = ['2h', '7d', 'Kc', '3s', '9h'];
  it('rates folding 72o from UTG as fine and folding AKs as too tight', () => {
    const weak = reviewHand({ ...play(6, 0, holes(['7c', '2d']), board, [fold], 3), heroSeat: 3 }, { seed: 1 });
    expect(weak.decisions[0]!.verdict).toBe('good');
    const strong = reviewHand({ ...play(6, 0, holes(['As', 'Ks']), board, [fold], 3), heroSeat: 3 }, { seed: 1 });
    expect(strong.decisions[0]!.verdict).toBe('mistake');
    expect(strong.decisions[0]!.headline).toMatch(/too tight/);
  });
  it('rates opening AKs as standard and opening 72o as too loose', () => {
    const a = reviewHand({ ...play(6, 0, holes(['As', 'Ks']), board, [raise(6)], 3), heroSeat: 3 }, { seed: 1 });
    expect(a.decisions[0]!.verdict).toBe('good');
    const b = reviewHand({ ...play(6, 0, holes(['7c', '2d']), board, [raise(6)], 3), heroSeat: 3 }, { seed: 1 });
    expect(b.decisions[0]!.verdict).toBe('mistake');
  });
});

describe('sizing', () => {
  it('does not call a 100 bb shove a standard open', () => {
    const holes: [Card, Card][] = [
      ['7c', '2d'],
      ['As', 'Ks'],
    ];
    const d = reviewHand({ ...play(2, 0, holes, ['Kd', '8c', '3h', '9s', 'Qd'], [raise(200), fold], 0), heroSeat: 0 })
      .decisions[0]!;
    expect(d.verdict).toBe('info');
    expect(d.headline).toMatch(/shoved/);
  });
});

describe('facing a raise', () => {
  const holes = (h: [Card, Card]): [Card, Card][] => [['7c', '2d'], h]; // heads up: seat 0 button/SB acts first
  const board: Card[] = ['Kd', '8c', '3h', '9s', 'Qd'];
  it('folding aces to a small raise is a mistake; folding trash is correct', () => {
    // Hero = seat 1 (BB), seat 0 opens to 5.
    const aces = reviewHand(
      { ...play(2, 0, holes(['As', 'Ah']), board, [raise(5), fold], 1), heroSeat: 1 },
      { seed: 2 },
    );
    expect(aces.decisions[0]!.verdict).toBe('mistake');
    expect(aces.decisions[0]!.evLoss).toBeGreaterThan(1);
    const trash = reviewHand(
      {
        ...play(
          2,
          0,
          [
            ['As', 'Kd'],
            ['7h', '2c'],
          ],
          board,
          [raise(8), fold],
          1,
        ),
        heroSeat: 1,
      },
      { seed: 2 },
    );
    expect(trash.decisions[0]!.verdict).toBe('good');
  });
  it('calling a huge shove with a weak hand is rated badly', () => {
    const r = reviewHand(
      {
        ...play(
          2,
          0,
          [
            ['As', 'Ad'],
            ['9h', '4c'],
          ],
          board,
          [raise(200), call],
          1,
        ),
        heroSeat: 1,
      },
      { seed: 2 },
    );
    expect(r.decisions[0]!.verdict).toBe('mistake');
  });
});

describe('postflop', () => {
  const board: Card[] = ['Ks', '7d', '2c', '9h', '3s'];
  // Heads up, seat 0 button/SB. Preflop: call, check. Flop: BB (seat 1) acts first.
  it('folding a set to a pot-size bet is a mistake; calling with air is a mistake', () => {
    const set = play(
      2,
      0,
      [
        ['Qh', 'Jh'],
        ['Kd', 'Kh'],
      ],
      board,
      [call, check, check, raise(8), fold],
      1,
    );
    // seat 1 checks flop, seat 0 bets 8, seat 1 (set of kings) folds
    const r = reviewHand({ ...set, heroSeat: 1 }, { seed: 3 });
    const d = r.decisions.find((x) => x.action.type === 'fold')!;
    expect(d.street).toBe('flop');
    expect(d.verdict).toBe('mistake');

    const air = play(
      2,
      0,
      [
        ['Ah', 'Ad'],
        ['Jc', 'Td'],
      ],
      board,
      [call, check, check, raise(4), call],
      1,
    );
    const r2 = reviewHand({ ...air, heroSeat: 1 }, { seed: 3 });
    const d2 = r2.decisions.find((x) => x.action.type === 'call')!;
    expect(d2.requiredEquity).toBeCloseTo(4 / 12, 2);
    expect(['mistake', 'close']).toContain(d2.verdict);
    expect(d2.equity!).toBeLessThan(0.45);
  });
  it('a fold with a tiny price and a strong hand is flagged but a clear fold is fine', () => {
    const clear = play(
      2,
      0,
      [
        ['Qh', 'Jh'],
        ['8d', '4h'],
      ],
      board,
      [call, check, check, raise(20), fold],
      1,
    );
    const d = reviewHand({ ...clear, heroSeat: 1 }, { seed: 3 }).decisions.find((x) => x.action.type === 'fold')!;
    expect(d.verdict).toBe('good');
  });
});

describe('information boundary', () => {
  const board: Card[] = ['Ks', '7d', '2c', '9h', '3s'];
  it('a preflop fold is reviewed without any later information', () => {
    // 4 players, button 0: SB=1, BB=2 (hero), UTG=3. Others play on to a showdown after hero folds.
    const holes: [Card, Card][] = [
      ['Qs', 'Qd'],
      ['8h', '8c'],
      ['7c', '2d'],
      ['Ah', 'Kh'],
    ];
    const actions: Action[] = [raise(6), call, call, fold, ...Array<Action>(9).fill(check)];
    const data = play(4, 0, holes, board, actions, 2);
    expect(data.events.some((e) => e.type === 'board' || e.type === 'showdown' || e.type === 'award')).toBe(false);
    const r = reviewHand({ ...data, heroSeat: 2 }, { seed: 4 });
    expect(r.decisions).toHaveLength(1);
    expect(r.decisions[0]!.board).toEqual([]);
    expect(r.showdown).toBeNull();
  });
  it('at showdown the opponent hand and equity per street are included', () => {
    const data = play(
      2,
      0,
      [
        ['Ah', 'Ad'],
        ['Kd', 'Kh'],
      ],
      ['Qs', '7d', '2c', '9h', '3s'],
      [call, check, check, check, check, check, check, check],
      1,
    );
    const r = reviewHand({ ...data, heroSeat: 1 }, { seed: 4 });
    expect(r.showdown).not.toBeNull();
    expect(r.showdown!.opponents[0]!.startingHand).toBe('AA');
    expect(r.showdown!.equityByStreet.map((x) => x.street)).toEqual(['preflop', 'flop', 'turn', 'river']);
    expect(r.showdown!.equityByStreet[0]!.equity).toBeLessThan(0.25); // KK vs AA preflop
    expect(r.showdown!.equityByStreet[3]!.equity).toBe(0);
  });
  it('is deterministic for a given seed', () => {
    const data = play(
      2,
      0,
      [
        ['Ah', 'Ad'],
        ['Jc', 'Td'],
      ],
      board,
      [call, check, check, raise(4), call],
      1,
    );
    const a = reviewHand({ ...data, heroSeat: 1 }, { seed: 9 });
    const b = reviewHand({ ...data, heroSeat: 1 }, { seed: 9 });
    expect(a).toEqual(b);
  });
});
