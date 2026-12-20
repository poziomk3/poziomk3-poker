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

describe('the action that closes a street', () => {
  // Heads-up on the flop: Bob (seat 1) acts last and the turn card arrives. Everyone's last action is cleared by
  // then, so the sound has to be worked out from who was to act.
  const seats = (bob: object, alice: object = {}) => [makeSeat(0, alice), makeSeat(1, bob), null, null, null, null];
  const flop = (bob: object = {}, alice: object = {}) =>
    makeView({ you: null, street: 'flop', toAct: 1, board: ['2c', '7d', '9h'], seats: seats(bob, alice) });
  const turn = (bob: object = {}, alice: object = {}) =>
    makeView({ you: null, street: 'turn', toAct: 0, board: ['2c', '7d', '9h', 'Kd'], seats: seats(bob, alice) });

  it('checks before the new card is turned over', () => {
    const out = soundCues(flop({ bet: 0 }), turn());
    expect(out.map((c) => c.cue)).toEqual(['check', 'flip']);
    expect(out[0]!.delay).toBeLessThan(out[1]!.delay);
  });

  it('calls with chips when the last player had something to call', () => {
    expect(cues(flop({ bet: 20 }, { bet: 60 }), turn())).toEqual(['chips', 'flip']);
  });

  it('folds when the last player to act folded', () => {
    expect(cues(flop({ bet: 0, folded: false }), turn({ folded: true }))).toEqual(['fold', 'flip']);
  });

  it('sounds the all-in when the last player to act went all-in', () => {
    expect(cues(flop({ bet: 0, allIn: false }), turn({ allIn: true }))).toEqual(['allIn', 'flip']);
  });

  it('does not sound twice when the action itself came through', () => {
    const acted = { lastAction: { action: 'check', amount: 0, to: 0, allIn: false } };
    expect(cues(flop(), turn(acted)).sort()).toEqual(['check', 'flip']);
  });

  it('stays quiet when the street did not change', () => {
    expect(cues(flop(), flop())).toEqual([]);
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
