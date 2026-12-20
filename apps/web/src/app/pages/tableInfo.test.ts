import { describe, expect, it } from 'vitest';
import { SETTINGS } from '@/test/fixtures';
import { translator } from '../messages';
import { infoRows as rows } from './tableInfo';

const infoRows = (settings: Parameters<typeof rows>[0], hand: number) => rows(settings, hand, translator());
const value = (list: ReturnType<typeof infoRows>, id: string) => list.find((r) => r.id === id)?.value;

describe('infoRows', () => {
  it('summarises the table rules', () => {
    const rows = infoRows(SETTINGS, 7);
    expect(value(rows, 'blinds')).toBe('10 / 20');
    expect(value(rows, 'stack')).toBe('1,000 (50 big blinds)');
    expect(value(rows, 'time')).toBe('30 seconds');
    expect(value(rows, 'seats')).toBe('6');
    expect(value(rows, 'hand')).toBe('#7');
  });

  it('describes every refill rule in words', () => {
    const rule = (rebuys: (typeof SETTINGS)['rebuys']) => value(infoRows({ ...SETTINGS, rebuys }, 1), 'refills');
    expect(rule({ mode: 'off' })).toBe('Not allowed');
    expect(rule({ mode: 'unlimited' })).toBe('Unlimited');
    expect(rule({ mode: 'limited', max: 1 })).toBe('Once per player');
    expect(rule({ mode: 'limited', max: 3 })).toBe('Up to 3 per player');
  });

  it('uses the singular for one second', () => {
    expect(value(infoRows({ ...SETTINGS, turnSeconds: 1 }, 1), 'time')).toBe('1 second');
  });

  it('says so before the first hand', () => {
    expect(value(infoRows(SETTINGS, 0), 'hand')).toBe('Not started');
  });
});
