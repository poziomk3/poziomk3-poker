import { describe, expect, it } from 'vitest';
import { SETTINGS } from '@/test/fixtures';
import { DEFAULT_FORM, fromSettings, toSettings } from './form';

describe('settings form model', () => {
  it('turns the default form into valid table settings', () => {
    expect(toSettings(DEFAULT_FORM)).toEqual({
      maxSeats: 6,
      startingStack: 200,
      blinds: { small: 1, big: 2 },
      turnSeconds: 30,
      rebuys: { mode: 'limited', max: 2 },
    });
  });

  it('only keeps the refill limit when refills are limited', () => {
    expect(toSettings({ ...DEFAULT_FORM, rebuyMode: 'off' }).rebuys).toEqual({ mode: 'off' });
    expect(toSettings({ ...DEFAULT_FORM, rebuyMode: 'unlimited' }).rebuys).toEqual({ mode: 'unlimited' });
    expect(toSettings({ ...DEFAULT_FORM, rebuyMode: 'limited', rebuyMax: 5 }).rebuys).toEqual({
      mode: 'limited',
      max: 5,
    });
  });

  it('round-trips settings through the form', () => {
    expect(toSettings(fromSettings(SETTINGS))).toEqual(SETTINGS);
    const off = { ...SETTINGS, rebuys: { mode: 'off' } as const };
    expect(toSettings(fromSettings(off))).toEqual(off);
  });
});
