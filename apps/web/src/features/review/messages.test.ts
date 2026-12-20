import { describe, expect, it } from 'vitest';
import { translator } from './messages';

const t = translator() as (k: string, p?: Record<string, number>) => string;

describe('review messages', () => {
  it('has words for every street, verdict and grade the review can show', () => {
    for (const key of ['preflop', 'flop', 'turn', 'river']) expect(t(`street.${key}`)).not.toBe(`street.${key}`);
    for (const key of ['good', 'close', 'mistake', 'info']) expect(t(`verdict.${key}`)).not.toBe(`verdict.${key}`);
    for (const key of ['none', 'clean', 'solid', 'mixed', 'costly']) expect(t(`grade.${key}`)).not.toBe(`grade.${key}`);
  });

  it('counts mistakes in the singular and the plural', () => {
    expect(t('count.mistake', { n: 1 })).toBe('1 mistake');
    expect(t('count.mistake', { n: 3 })).toBe('3 mistakes');
  });
});
