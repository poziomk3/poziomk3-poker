import { describe, expect, it } from 'vitest';
import { SETTINGS } from '@/test/fixtures';
import { infoRows } from './tableInfo';

const value = (rows: ReturnType<typeof infoRows>, label: string) => rows.find((r) => r.label === label)?.value;

describe('infoRows', () => {
  it('summarises the table rules', () => {
    const rows = infoRows(SETTINGS, 7);
    expect(value(rows, 'Blinds')).toBe('10 / 20');
    expect(value(rows, 'Starting stack')).toBe(`${(1000).toLocaleString()} (50 big blinds)`);
    expect(value(rows, 'Time to act')).toBe('30 seconds');
    expect(value(rows, 'Seats')).toBe('6');
    expect(value(rows, 'Hand')).toBe('#7');
  });

  it('describes every refill rule in words', () => {
    const rule = (rebuys: (typeof SETTINGS)['rebuys']) => value(infoRows({ ...SETTINGS, rebuys }, 1), 'Refills');
    expect(rule({ mode: 'off' })).toBe('Not allowed');
    expect(rule({ mode: 'unlimited' })).toBe('Unlimited');
    expect(rule({ mode: 'limited', max: 1 })).toBe('Once per player');
    expect(rule({ mode: 'limited', max: 3 })).toBe('Up to 3 per player');
  });

  it('says so before the first hand', () => {
    expect(value(infoRows(SETTINGS, 0), 'Hand')).toBe('Not started');
  });
});
