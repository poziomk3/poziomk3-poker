import { describe, expect, it } from 'vitest';
import type { Card } from '@poker/engine';
import { handInfo } from './handInfo';

const c = (s: string) => s.split(' ') as Card[];

describe('handInfo', () => {
  it('shows nothing for high card', () => {
    expect(handInfo(c('As Kd'), [])).toBeNull();
    expect(handInfo(c('As Kd'), c('2c 7d 9h'))).toBeNull();
  });

  it('names a pocket pair preflop', () => {
    expect(handInfo(c('Ks Kd'), [])).toEqual({ id: 'pair', tier: 1 });
    expect(handInfo(c('Qs Qd'), [])?.id).toBe('pair');
  });

  it('describes made hands and ranks them in tiers', () => {
    expect(handInfo(c('As 7d'), c('Ac 2d 9h'))).toEqual({ id: 'pair', tier: 1 });
    expect(handInfo(c('As 7d'), c('Ac 7h 9h'))).toEqual({ id: 'twoPair', tier: 2 });
    expect(handInfo(c('As Ad'), c('Ac 7h 9h'))).toEqual({ id: 'trips', tier: 2 });
    expect(handInfo(c('5s 6d'), c('7c 8h 9s'))).toEqual({ id: 'straight', tier: 3 });
    expect(handInfo(c('As 2s'), c('7s 8s 9s'))).toEqual({ id: 'flush', tier: 3 });
    expect(handInfo(c('As Ad'), c('Ac 7h 7d'))).toEqual({ id: 'fullHouse', tier: 4 });
    expect(handInfo(c('As Ad'), c('Ac Ah 7d'))).toEqual({ id: 'quads', tier: 4 });
  });

  it('knows the wheel and the royal flush', () => {
    expect(handInfo(c('As 2d'), c('3c 4h 5s'))?.id).toBe('straight');
    expect(handInfo(c('As Ks'), c('Qs Js Ts'))?.id).toBe('straightFlush');
  });

  it('says when the board plays on the river', () => {
    expect(handInfo(c('2c 3d'), c('5s 6d 7c 8h 9s'))?.id).toBe('boardPlays');
  });
});
