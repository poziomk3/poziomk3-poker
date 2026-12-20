import { describe, expect, it } from 'vitest';
import { makeSeat, makeView } from '@/test/fixtures';
import { ACTION_GAP_MS, gapBefore } from './pacing';

const act = (action: 'fold' | 'check' | 'call' | 'raise', to = 0) => ({ action, amount: to, to, allIn: false });
const withBobAction = (a: ReturnType<typeof act> | null, over = {}) =>
  makeView({ seats: [makeSeat(0), makeSeat(1, { lastAction: a }), null, null, null, null], ...over });

describe('gapBefore', () => {
  it('shows the first view and a new hand at once', () => {
    expect(gapBefore(null, makeView())).toBe(0);
    expect(gapBefore(makeView({ handNumber: 1 }), makeView({ handNumber: 2 }))).toBe(0);
  });

  it('shows changes that are not actions at once (a seat taken, a reconnect, a timer)', () => {
    const before = withBobAction(null);
    expect(gapBefore(before, withBobAction(null, { deadline: 123 }))).toBe(0);
    expect(gapBefore(before, withBobAction(null, { pot: 50 }))).toBe(0);
  });

  it('spaces out what an opponent does', () => {
    expect(gapBefore(withBobAction(null), withBobAction(act('fold')))).toBe(ACTION_GAP_MS);
    expect(gapBefore(withBobAction(act('call', 20)), withBobAction(act('raise', 60)))).toBe(ACTION_GAP_MS);
  });

  it('does not treat the same action as new', () => {
    expect(gapBefore(withBobAction(act('check')), withBobAction(act('check'), { deadline: 9 }))).toBe(0);
  });

  it('never makes you wait for your own action', () => {
    const mine = makeView({
      seats: [makeSeat(0, { lastAction: act('call', 20) }), makeSeat(1), null, null, null, null],
    });
    expect(gapBefore(makeView(), mine)).toBe(0);
  });

  it('still paces when your action and an opponent reply arrive together', () => {
    const both = makeView({
      seats: [
        makeSeat(0, { lastAction: act('raise', 60) }),
        makeSeat(1, { lastAction: act('fold') }),
        null,
        null,
        null,
        null,
      ],
    });
    expect(gapBefore(makeView(), both)).toBe(ACTION_GAP_MS);
  });

  it('does not pace across tables', () => {
    expect(gapBefore(withBobAction(null, { tableId: 'AAAAAA' }), withBobAction(act('fold')))).toBe(0);
  });
});
