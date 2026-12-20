import { describe, expect, it } from 'vitest';
import type { HistoryAction } from '@poker/table';
import { translator } from '../messages';
import { actionKind, actionText as words, boardForStreet } from './format';

const chips = (n: number) => n.toLocaleString('en');
const actionText = (a: HistoryAction, kind: Parameters<typeof words>[1], fmt = chips) =>
  words(a, kind, translator(), fmt);

const act = (over: Partial<HistoryAction>): HistoryAction => ({
  street: 'flop',
  player: 'Bob',
  action: 'raise',
  amount: 40,
  to: 40,
  allIn: false,
  ...over,
});

describe('hand history formatting', () => {
  it('slices the board by street', () => {
    const board = ['As', 'Kd', 'Qc', 'Jh', 'Ts'] as const;
    expect(boardForStreet([...board], 'preflop')).toEqual([]);
    expect(boardForStreet([...board], 'flop')).toEqual(['As', 'Kd', 'Qc']);
    expect(boardForStreet([...board], 'turn')).toEqual(['Jh']);
    expect(boardForStreet([...board], 'river')).toEqual(['Ts']);
  });

  it('calls a raise with nothing to call a bet', () => {
    expect(actionKind(act({}), 0)).toBe('bet');
    expect(actionKind(act({}), 20)).toBe('raise');
    expect(actionKind(act({ action: 'call' }), 20)).toBe('call');
  });

  it('words each kind of action', () => {
    expect(actionText(act({ action: 'fold' }), 'fold')).toBe('folds');
    expect(actionText(act({ action: 'check' }), 'check')).toBe('checks');
    expect(actionText(act({ action: 'call', amount: 1200 }), 'call')).toBe('calls 1,200');
    expect(actionText(act({ to: 60 }), 'bet')).toBe('bets 60');
    expect(actionText(act({ to: 90 }), 'raise')).toBe('raises to 90');
  });

  it('writes amounts in the unit it is given', () => {
    const bb = (n: number) => `${n / 20} BB`;
    expect(actionText(act({ amount: 40 }), 'call', bb)).toBe('calls 2 BB');
    expect(actionText(act({ to: 100 }), 'raise', bb)).toBe('raises to 5 BB');
  });
});
