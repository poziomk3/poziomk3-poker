import { mulberry32 } from '@poker/review';
import { PUSH_FOLD, STACKS, chartAt, classIndex } from '@poker/solver';
import { describe, expect, it } from 'vitest';
import { BANDS, type Spot, addResult, dealSpot, emptyStats, grade } from './drill';

const spot = (over: Partial<Spot>): Spot => ({ role: 'sb', stack: 10, cards: ['Ah', 'Ad'], hand: 'AA', ...over });
const gradeOf = (s: Spot, action: 'act' | 'fold') => grade(s, action, chartAt(s.stack), classIndex(s.hand));

describe('dealSpot', () => {
  it('deals two different cards and names the hand they make', () => {
    const rng = mulberry32(4);
    for (let i = 0; i < 200; i++) {
      const s = dealSpot(rng, ['sb', 'bb'], BANDS.all, STACKS);
      expect(s.cards[0]).not.toBe(s.cards[1]);
      expect(PUSH_FOLD.classes).toContain(s.hand);
    }
  });

  it('keeps to the seats and the stack range asked for', () => {
    const rng = mulberry32(8);
    for (let i = 0; i < 200; i++) {
      const s = dealSpot(rng, ['bb'], BANDS.short, STACKS);
      expect(s.role).toBe('bb');
      expect(s.stack).toBeGreaterThanOrEqual(BANDS.short[0]);
      expect(s.stack).toBeLessThanOrEqual(BANDS.short[1]);
    }
  });

  it('uses both seats and many stacks when allowed', () => {
    const rng = mulberry32(2);
    const spots = Array.from({ length: 300 }, () => dealSpot(rng, ['sb', 'bb'], BANDS.all, STACKS));
    expect(new Set(spots.map((s) => s.role))).toEqual(new Set(['sb', 'bb']));
    expect(new Set(spots.map((s) => s.stack)).size).toBeGreaterThan(20);
  });

  it('deals the same spots from the same seed', () => {
    const a = dealSpot(mulberry32(5), ['sb', 'bb'], BANDS.all, STACKS);
    const b = dealSpot(mulberry32(5), ['sb', 'bb'], BANDS.all, STACKS);
    expect(a).toEqual(b);
  });

  it('copes with a band that has no chart by taking the nearest stack', () => {
    const s = dealSpot(mulberry32(1), ['sb'], [100, 120], STACKS);
    expect(s.stack).toBe(20);
  });
});

describe('grade', () => {
  it('has no cost for pushing aces as the small blind, and a big one for folding them', () => {
    const right = gradeOf(spot({}), 'act');
    expect(right.correct).toBe(true);
    expect(right.loss).toBe(0);
    expect(right.best).toBe('act');
    const wrong = gradeOf(spot({}), 'fold');
    expect(wrong.correct).toBe(false);
    expect(wrong.loss).toBeGreaterThan(1);
    expect(wrong.evAct).toBeGreaterThan(wrong.evFold);
  });

  it('charges the cost of a bad push in big blinds', () => {
    const s = spot({ stack: 15, cards: ['7c', '2d'], hand: '72o' });
    const push = gradeOf(s, 'act');
    expect(push.correct).toBe(false);
    expect(push.best).toBe('fold');
    expect(push.evFold).toBe(-0.5);
    // The loss is exactly how much worse pushing is than folding.
    expect(push.loss).toBeCloseTo(push.evFold - push.evAct, 5);
    expect(gradeOf(s, 'fold').loss).toBe(0);
  });

  it('works for the big blind, where folding costs the whole blind', () => {
    const s = spot({ role: 'bb' });
    expect(gradeOf(s, 'act').correct).toBe(true);
    expect(gradeOf(s, 'fold').evFold).toBe(-1);
    expect(gradeOf(s, 'fold').loss).toBeGreaterThan(1);
    expect(gradeOf(s, 'fold').frequency).toBeGreaterThan(0.99);
  });

  it('accepts either action for a hand the solver mixes', () => {
    // Find a hand the big blind calls only some of the time at ten big blinds.
    const chart = chartAt(10);
    const i = chart.call.findIndex((f) => f > 0.3 && f < 0.7);
    expect(i).toBeGreaterThanOrEqual(0);
    const s = spot({ role: 'bb', hand: PUSH_FOLD.classes[i]! });
    expect(gradeOf(s, 'act').correct).toBe(true);
    expect(gradeOf(s, 'fold').correct).toBe(true);
  });
});

describe('stats', () => {
  it('starts empty and adds up hands, right answers and the big blinds lost', () => {
    let stats = emptyStats();
    expect(stats).toEqual({ hands: 0, correct: 0, lost: 0, streak: 0, best: 0 });
    stats = addResult(stats, gradeOf(spot({}), 'act'));
    stats = addResult(stats, gradeOf(spot({}), 'act'));
    expect(stats).toMatchObject({ hands: 2, correct: 2, lost: 0, streak: 2, best: 2 });
    const bad = gradeOf(spot({}), 'fold');
    stats = addResult(stats, bad);
    expect(stats).toMatchObject({ hands: 3, correct: 2, streak: 0, best: 2 });
    expect(stats.lost).toBeCloseTo(bad.loss, 5);
    stats = addResult(stats, gradeOf(spot({}), 'act'));
    expect(stats).toMatchObject({ streak: 1, best: 2 });
  });
});
