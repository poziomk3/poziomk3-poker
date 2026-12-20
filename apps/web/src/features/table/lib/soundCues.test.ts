import { describe, expect, it } from 'vitest';
import { makeSeat, makeView } from '@/test/fixtures';
import { BOARD_DEAL_DELAY_MS, FLOP_STAGGER_MS } from './pacing';
import { soundCues, tickSecond } from './soundCues';

const cues = (prev: Parameters<typeof soundCues>[0], next: Parameters<typeof soundCues>[1]) =>
  soundCues(prev, next).map((c) => c.cue);

describe('soundCues', () => {
  it('is silent without an earlier view of the same table', () => {
    expect(soundCues(null, makeView())).toEqual([]);
    expect(soundCues(makeView(), makeView({ tableId: 'OTHER', handNumber: 9 }))).toEqual([]);
  });

  it('deals a card sound per hole card (capped) when a new hand starts', () => {
    const prev = makeView({ phase: 'between-hands', handNumber: 1 });
    const out = soundCues(prev, makeView({ phase: 'hand', handNumber: 2 }));
    expect(out.filter((c) => c.cue === 'deal')).toHaveLength(4);
    expect(out[1]!.delay).toBeGreaterThan(out[0]!.delay);
  });

  it('flips once per new board card, when each card appears', () => {
    const flop = soundCues(makeView(), makeView({ board: ['2c', '7d', '9h'] }));
    expect(flop.map((c) => c.cue)).toEqual(['flip', 'flip', 'flip']);
    // The flop turns over one card at a time, after the bets have been seen going in.
    expect(flop.map((c) => c.delay)).toEqual([
      BOARD_DEAL_DELAY_MS,
      BOARD_DEAL_DELAY_MS + FLOP_STAGGER_MS,
      BOARD_DEAL_DELAY_MS + 2 * FLOP_STAGGER_MS,
    ]);
    const turn = soundCues(makeView({ board: ['2c', '7d', '9h'] }), makeView({ board: ['2c', '7d', '9h', 'Kd'] }));
    expect(turn).toEqual([{ cue: 'flip', delay: BOARD_DEAL_DELAY_MS }]);
  });

  it('reacts to other players actions', () => {
    const withAction = (a: NonNullable<ReturnType<typeof makeSeat>['lastAction']>) =>
      makeView({ seats: [makeSeat(0), makeSeat(1, { lastAction: a }), null, null, null, null] });
    const act = (action: 'fold' | 'check' | 'call' | 'raise', allIn = false) => ({ action, amount: 20, to: 20, allIn });
    expect(cues(makeView(), withAction(act('fold')))).toEqual(['fold']);
    expect(cues(makeView(), withAction(act('check')))).toEqual(['check']);
    expect(cues(makeView(), withAction(act('raise')))).toEqual(['chips']);
    expect(cues(makeView(), withAction(act('call', true)))).toEqual(['allIn']);
  });

  it('does not repeat a cue for an action it already saw', () => {
    const same = () =>
      makeView({
        seats: [
          makeSeat(0),
          makeSeat(1, { lastAction: { action: 'call', amount: 20, to: 20, allIn: false } }),
          null,
          null,
          null,
          null,
        ],
      });
    expect(cues(same(), same())).toEqual([]);
  });

  it('pings when it becomes your turn', () => {
    expect(cues(makeView({ toAct: 1 }), makeView({ toAct: 0 }))).toEqual(['turn']);
    expect(cues(makeView({ toAct: 0 }), makeView({ toAct: 0 }))).toEqual([]);
  });

  it('plays win or lose, slightly delayed, when the hand ends', () => {
    const won = soundCues(makeView(), makeView({ result: { showdown: true, payouts: [{ seat: 0, amount: 60 }] } }));
    expect(won).toEqual([{ cue: 'win', delay: 500 }]);
    const lost = soundCues(makeView(), makeView({ result: { showdown: true, payouts: [{ seat: 1, amount: 60 }] } }));
    expect(lost).toEqual([{ cue: 'lose', delay: 500 }]);
  });
});

describe('tickSecond', () => {
  const mine = (deadline: number) => makeView({ toAct: 0, deadline });
  it('ticks only in the last five seconds of your own turn', () => {
    expect(tickSecond(mine(10_000), 5_500)).toBe(5);
    expect(tickSecond(mine(10_000), 8_200)).toBe(2);
    expect(tickSecond(mine(10_000), 1_000)).toBeNull();
    expect(tickSecond(mine(10_000), 10_000)).toBeNull();
  });
  it('is silent when it is not your turn', () => {
    expect(tickSecond(makeView({ toAct: 1, deadline: 10_000 }), 9_000)).toBeNull();
    expect(tickSecond(null, 0)).toBeNull();
  });
});
