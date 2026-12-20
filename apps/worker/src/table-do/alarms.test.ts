import { describe, expect, it } from 'vitest';
import type { TableState } from '@poker/table';
import { EXPIRE_MS, isHandActive, nextAlarmAt, shouldExpire, shouldTick } from './alarms';

const busy = { anyone: true, handActive: true };
const idle = { anyone: false, handActive: false };
const finishing = { anyone: false, handActive: true };

describe('alarm planning', () => {
  it('ticks while someone is connected or a hand is still running', () => {
    expect(shouldTick(busy)).toBe(true);
    expect(shouldTick({ anyone: true, handActive: false })).toBe(true);
    expect(shouldTick(finishing)).toBe(true);
    expect(shouldTick(idle)).toBe(false);
  });

  it('wakes at the game deadline while the table is live', () => {
    expect(nextAlarmAt(5_000, busy, 1_000)).toBe(5_000);
    expect(nextAlarmAt(5_000, finishing, 1_000)).toBe(5_000);
  });

  it('only checks for expiry when nobody is there, ignoring game deadlines', () => {
    expect(nextAlarmAt(5_000, idle, 1_000)).toBe(1_000 + EXPIRE_MS);
    expect(nextAlarmAt(null, busy, 1_000)).toBe(1_000 + EXPIRE_MS);
  });

  it('never schedules an alarm in the past or in a tight loop', () => {
    expect(nextAlarmAt(500, busy, 1_000)).toBe(1_050);
  });

  it('expires only tables nobody uses, after the idle period', () => {
    expect(shouldExpire(idle, 0, EXPIRE_MS)).toBe(true);
    expect(shouldExpire(idle, 0, EXPIRE_MS - 1)).toBe(false);
    expect(shouldExpire({ anyone: true, handActive: false }, 0, EXPIRE_MS * 2)).toBe(false);
    expect(shouldExpire(finishing, 0, EXPIRE_MS * 2)).toBe(false);
  });

  it('knows when a hand is active', () => {
    const state = (hand: unknown) => ({ hand }) as unknown as TableState;
    expect(isHandActive(state(null))).toBe(false);
    expect(isHandActive(state({ street: 'complete' }))).toBe(false);
    expect(isHandActive(state({ street: 'flop' }))).toBe(true);
  });
});
