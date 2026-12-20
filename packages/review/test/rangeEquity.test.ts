import { cardId } from '@poker/engine';
import { describe, expect, it } from 'vitest';
import { addRangeEquity, classesToCombos, emptyRun, mulberry32, parseRange, summarize } from '../src';

const ids = (...cards: string[]) => cards.map((c) => cardId(c as Parameters<typeof cardId>[0]));
const combo = (a: string, b: string): [number, number] => [cardId(a as never), cardId(b as never)];
const run = (hero: [number, number][], villain: [number, number][] | null, board: number[], n = 20000) => {
  const r = emptyRun();
  const ok = addRangeEquity(r, hero, villain, board, n, mulberry32(42));
  return { ok, result: summarize(r) };
};

describe('range equity', () => {
  it('matches the well-known preflop numbers', () => {
    // Aces against kings is about 82% to 18%.
    const aa = run([combo('As', 'Ac')], [combo('Kh', 'Kd')], []).result!;
    expect(aa.equity).toBeGreaterThan(0.8);
    expect(aa.equity).toBeLessThan(0.84);
    // Ace-king suited against queens is a coin flip, slightly behind.
    const ak = run([combo('As', 'Ks')], [combo('Qh', 'Qd')], []).result!;
    expect(ak.equity).toBeGreaterThan(0.43);
    expect(ak.equity).toBeLessThan(0.48);
  });

  it('is certain when the board is complete and the hand is the nuts', () => {
    const board = ids('Ts', 'Js', 'Qs', '2d', '3c');
    const r = run([combo('As', 'Ks')], [combo('Ah', 'Ad')], board, 200).result!;
    expect(r.equity).toBe(1);
    expect(r.margin).toBe(0);
  });

  it('splits the pot on a tie', () => {
    const board = ids('As', 'Ks', 'Qs', 'Js', 'Ts');
    const r = run([combo('2c', '3c')], [combo('2d', '3d')], board, 200).result!;
    expect(r.equity).toBe(0.5);
  });

  it('works range against range', () => {
    const hero = classesToCombos(parseRange('QQ+, AKs').classes);
    const villain = classesToCombos(parseRange('22-99, ATs+').classes);
    const r = run(hero, villain, []).result!;
    expect(r.equity).toBeGreaterThan(0.6);
    expect(r.equity).toBeLessThan(0.75);
  });

  it('treats a missing range as any hand', () => {
    const r = run([combo('As', 'Ac')], null, []).result!;
    expect(r.equity).toBeGreaterThan(0.83);
    expect(r.equity).toBeLessThan(0.87);
  });

  it('leaves out hands that clash with the board', () => {
    // The king of diamonds is on the board, so only the three king pairs without it can be dealt.
    const board = ids('Kd', 'Qc', '2h');
    const r = run([combo('As', 'Ac')], classesToCombos(['KK']), board, 500);
    expect(r.ok).toBe(true);
    // Against a flopped set of kings, aces win about one time in ten: one of the two other aces makes a bigger set.
    expect(r.result!.equity).toBeGreaterThan(0.07);
    expect(r.result!.equity).toBeLessThan(0.13);
  });

  it('says so when nothing can be dealt', () => {
    expect(run([combo('As', 'Ac')], [combo('As', 'Kd')], []).ok).toBe(false);
    // Every ace pair that is left once the board's ace is gone clashes with the hero's own aces.
    expect(run([combo('As', 'Ac')], classesToCombos(['AA']), ids('Ah', 'Kd', '7c')).ok).toBe(false);
    expect(run([combo('As', 'Ac')], [], []).ok).toBe(false);
    expect(run([], [combo('Kh', 'Kd')], []).ok).toBe(false);
    const board = ids('As', 'Ac', '2d');
    expect(run([combo('As', 'Ac')], [combo('Kh', 'Kd')], board).ok).toBe(false);
    expect(summarize(emptyRun())).toBeNull();
  });

  it('gets more exact with more deals and adds runs together', () => {
    const r = emptyRun();
    const rng = mulberry32(9);
    addRangeEquity(r, [combo('As', 'Ks')], [combo('Qh', 'Qd')], [], 2000, rng);
    const early = summarize(r)!;
    addRangeEquity(r, [combo('As', 'Ks')], [combo('Qh', 'Qd')], [], 18000, rng);
    const late = summarize(r)!;
    expect(late.samples).toBe(20000);
    expect(late.margin).toBeLessThan(early.margin);
    expect(late.margin).toBeLessThan(0.01);
  });
});
