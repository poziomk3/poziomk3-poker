import { describe, expect, it } from 'vitest';
import { type Card, newDeck, shuffle, evaluate5, evaluateBest, categoryOf, HandCategory } from '../src';

const h = (s: string) => s.split(' ') as Card[];

describe('cards', () => {
  it('has 52 unique cards', () => {
    expect(new Set(newDeck()).size).toBe(52);
  });
  it('shuffle keeps all cards and is deterministic with an injected RNG', () => {
    const rng = (max: number) => max - 1; // always last index
    const a = shuffle(newDeck(), rng);
    expect([...a].sort()).toEqual([...newDeck()].sort());
    expect(shuffle(newDeck(), rng)).toEqual(a);
  });
});

describe('evaluator', () => {
  it('ranks categories in order', () => {
    const hands = [
      'As Kd 9c 5h 3d', // high card
      'As Ad 9c 5h 3d', // pair
      'As Ad 9c 9h 3d', // two pair
      'As Ad Ac 5h 3d', // trips
      '5s 4d 3c 2h Ad', // wheel straight
      'Ks 9s 7s 5s 3s', // flush
      'As Ad Ac 5h 5d', // full house
      'As Ad Ac Ah 3d', // quads
      '9s 8s 7s 6s 5s', // straight flush
    ].map((x) => evaluate5(h(x)));
    for (let i = 1; i < hands.length; i++) expect(hands[i]!).toBeGreaterThan(hands[i - 1]!);
    expect(hands.map(categoryOf)).toEqual(Object.values(HandCategory));
  });
  it('wheel loses to six-high straight; royal beats straight flush', () => {
    expect(evaluate5(h('6s 5d 4c 3h 2d'))).toBeGreaterThan(evaluate5(h('5s 4d 3c 2h Ad')));
    expect(evaluate5(h('As Ks Qs Js Ts'))).toBeGreaterThan(evaluate5(h('9s 8s 7s 6s 5s')));
  });
  it('breaks ties by kickers and treats equal hands as equal', () => {
    expect(evaluate5(h('As Ad Kc 5h 3d'))).toBeGreaterThan(evaluate5(h('As Ad Qc 5h 3d')));
    expect(evaluate5(h('As Kd Qc Jh 9d'))).toBe(evaluate5(h('Ac Kh Qd Js 9c')));
  });
  it('picks best five of seven (board plays)', () => {
    const board = h('As Ks Qs Js Ts');
    expect(evaluateBest([...board, '2c', '3d'] as Card[])).toBe(evaluate5(board));
    expect(categoryOf(evaluateBest(h('Ah Ad Ac Kd Ks 2c 3d')))).toBe(HandCategory.FullHouse);
  });
});
