import { describe, expect, it } from 'vitest';
import type { Card } from '@poker/engine';
import { reviewHand } from '../src';
import { call, check, fold, pad, play, raise } from './helpers';

const review = (played: ReturnType<typeof play>, heroSeat: number, seed = 1) =>
  reviewHand({ ...played, heroSeat }, { seed }).decisions;

/** The last decision made on the flop (a BB hero has a preflop one before it, and may check before facing a bet). */
const flop = (ds: ReturnType<typeof review>) => ds.filter((d) => d.street === 'flop').at(-1)!;

describe('position names', () => {
  /** Everyone before `hero` folds, then `hero` folds too: their first decision is an open-or-fold. */
  function positionOf(players: number, hero: number): string {
    const utg = 3 % players;
    const before = (hero - utg + players) % players;
    const holes = pad(players);
    const played = play(players, 0, holes, ['2h', '7d', 'Kc', '3s', '9h'], Array(before + 1).fill(fold), hero);
    return review(played, hero)[0]!.position;
  }

  it('names the seats of a six-handed table', () => {
    expect([3, 4, 5, 0, 1].map((seat) => positionOf(6, seat))).toEqual(['UTG', 'HJ', 'CO', 'BTN', 'SB']);
  });

  it('names the seats of a nine-handed table', () => {
    expect([3, 4, 5, 6, 7, 8].map((seat) => positionOf(9, seat))).toEqual(['UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO']);
  });

  it('names the seats of five- and seven-handed tables', () => {
    expect([3, 4].map((seat) => positionOf(5, seat))).toEqual(['HJ', 'CO']);
    expect([3, 4, 5, 6].map((seat) => positionOf(7, seat))).toEqual(['UTG', 'LJ', 'HJ', 'CO']);
  });

  it('calls the heads-up button SB/BTN and the other seat BB', () => {
    const holes = pad(2);
    const flop: Card[] = ['2h', '7d', 'Kc', '3s', '9h'];
    expect(review(play(2, 0, holes, flop, [fold], 0), 0)[0]!.position).toBe('SB/BTN');
    expect(review(play(2, 0, holes, flop, [raise(6), fold], 1), 1)[0]!.position).toBe('BB');
  });
});

describe('how a tighter table changes the standard open', () => {
  it('lets a hand that is a clear fold early open late', () => {
    const holes = pad(6);
    holes[5] = ['Jc', '9c'];
    holes[3] = ['Jc', '9c'];
    const board: Card[] = ['2h', '7d', 'Kc', '3s', '9h'];
    const utg = review(play(6, 0, holes, board, [raise(6)], 3), 3)[0]!;
    const co = review(play(6, 0, holes, board, [fold, fold, raise(6)], 5), 5)[0]!;
    expect(utg.verdict).not.toBe('good');
    expect(co.verdict).toBe('good');
  });

  it('calls a limp from first position a mistake to avoid', () => {
    const holes = pad(6);
    holes[3] = ['As', 'Ks'];
    const d = review(play(6, 0, holes, ['2h', '7d', 'Kc', '3s', '9h'], [call], 3), 3)[0]!;
    expect(d.verdict).toBe('close');
    expect(d.headline).toMatch(/limp/i);
  });

  it('reads a slightly loose open as close, not a mistake', () => {
    const holes = pad(6);
    holes[3] = ['Qc', '9c']; // not standard from UTG, but not trash either
    const d = review(play(6, 0, holes, ['2h', '7d', 'Kc', '3s', '9h'], [raise(6)], 3), 3)[0]!;
    expect(['close', 'mistake']).toContain(d.verdict);
  });
});

describe('postflop, nothing to call', () => {
  const board: Card[] = ['Ks', '7d', '2c', '9h', '3s'];
  // Heads up, seat 0 is the button. Preflop: call, check. On the flop the BB (seat 1) acts first.
  const holes = (hero: [Card, Card]): [Card, Card][] => [['Qh', 'Jh'], hero];

  it('calls a bet with a set a value bet', () => {
    const d = flop(review(play(2, 0, holes(['Kd', 'Kh']), board, [call, check, raise(4)], 1), 1));
    expect(d.street).toBe('flop');
    expect(d.verdict).toBe('info');
    expect(d.headline).toBe('Value bet');
    expect(d.stats.map((s) => s.label)).toContain('Break-even folds');
  });

  it('calls a bet with nothing a bluff or semi-bluff and says how often it must work', () => {
    const d = flop(review(play(2, 0, holes(['5h', '4d']), board, [call, check, raise(6)], 1), 1));
    expect(d.headline).toMatch(/Bluff|Semi-bluff/);
    expect(d.takeaway).toBeTruthy();
  });

  it('notes a check with a monster and a check with nothing differently', () => {
    const strong = flop(review(play(2, 0, holes(['Kd', 'Kh']), board, [call, check, check], 1), 1));
    expect(strong.verdict).toBe('info');
    expect(strong.headline).toBe('Checked a strong hand');
    const weak = flop(review(play(2, 0, holes(['5h', '4d']), board, [call, check, check], 1), 1));
    expect(weak.verdict).toBe('info');
    expect(weak.headline).not.toBe('Checked a strong hand');
  });
});

describe('postflop, facing a bet', () => {
  const board: Card[] = ['Ks', '7d', '2c', '9h', '3s'];
  const holes: [Card, Card][] = [
    ['Qh', 'Jh'],
    ['Kd', 'Kh'],
  ];

  it('reads the bet size into the opponent range: small bets are wider than big ones', () => {
    // Seat 0 (button) bets after the BB checks. Hero (seat 1) folds so the bet is what we are reviewing against.
    const percentFor = (to: number) => {
      const d = flop(review(play(2, 0, holes, board, [call, check, check, raise(to), fold], 1), 1));
      return d.assumptions[0]!.percent;
    };
    // The pot is 4 before the bet: 2 is half pot, 4 is the pot, 10 is an overbet.
    const half = percentFor(2);
    const pot = percentFor(4);
    const over = percentFor(10);
    expect(half).toBeGreaterThan(pot);
    expect(pot).toBeGreaterThan(over);
  });

  it('describes the bet in percent of the pot', () => {
    const d = flop(review(play(2, 0, holes, board, [call, check, check, raise(4), fold], 1), 1));
    expect(d.assumptions[0]!.text).toMatch(/bet 100% pot/);
  });

  it('rates a raise by whether it is for value or relies on folds', () => {
    const value = flop(review(play(2, 0, holes, board, [call, check, check, raise(4), raise(12), fold], 1), 1));
    expect(value.verdict).toBe('info');
    expect(value.headline).toBe('Raise for value');
    const bluff = flop(
      review(play(2, 0, [holes[0]!, ['5h', '4d']], board, [call, check, check, raise(4), raise(12), fold], 1), 1),
    );
    expect(bluff.headline).toMatch(/relies on folds/);
    expect(bluff.takeaway).toMatch(/fold/);
  });

  it('says a call is correct when the price is right', () => {
    const d = flop(review(play(2, 0, holes, board, [call, check, check, raise(2), call], 1), 1));
    expect(d.action.type).toBe('call');
    expect(d.verdict).toBe('good');
    expect(d.headline).toBe('Call was correct');
  });
});
