import { describe, expect, it } from 'vitest';
import type { DecisionReview, HandReview, Verdict } from '@poker/review';
import { gradeReview } from './grade';

const decision = (verdict: Verdict, evLoss = 0, headline: string = verdict): DecisionReview =>
  ({ verdict, evLoss, headline, street: 'flop' }) as DecisionReview;

const hand = (decisions: DecisionReview[]): HandReview => {
  const summary = { good: 0, close: 0, mistake: 0, info: 0 };
  for (const d of decisions) summary[d.verdict]++;
  return { hole: ['As', 'Kd'], decisions, showdown: null, summary };
};

describe('gradeReview', () => {
  it('scores the share of rated decisions that were right, a close call counting half', () => {
    expect(gradeReview(hand([decision('good'), decision('good')])).score).toBe(100);
    expect(gradeReview(hand([decision('good'), decision('mistake')])).score).toBe(50);
    expect(gradeReview(hand([decision('good'), decision('close')])).score).toBe(75);
    expect(gradeReview(hand([decision('mistake')])).score).toBe(0);
  });

  it('ignores informational decisions', () => {
    const g = gradeReview(hand([decision('info'), decision('good'), decision('info')]));
    expect(g.score).toBe(100);
  });

  it('gives each score a word and a tone', () => {
    expect(gradeReview(hand([decision('good')]))).toMatchObject({ label: 'Clean', tone: 'good' });
    expect(gradeReview(hand([decision('good'), decision('good'), decision('close')]))).toMatchObject({
      label: 'Solid',
      tone: 'good',
    });
    expect(gradeReview(hand([decision('good'), decision('mistake')]))).toMatchObject({ label: 'Mixed', tone: 'close' });
    expect(gradeReview(hand([decision('mistake')]))).toMatchObject({ label: 'Costly', tone: 'mistake' });
  });

  it('has no score when nothing could be rated', () => {
    expect(gradeReview(hand([decision('info')]))).toMatchObject({ score: null, tone: 'none' });
    expect(gradeReview(hand([]))).toMatchObject({ score: null, key: null });
  });

  it('picks the worst decision, the most costly one first, as the key decision', () => {
    const g = gradeReview(
      hand([decision('good', 0, 'fine'), decision('mistake', 1, 'small'), decision('mistake', 4, 'big')]),
    );
    expect(g.key?.headline).toBe('big');
    expect(gradeReview(hand([decision('close', 0, 'close one'), decision('good', 0, 'fine')])).key?.headline).toBe(
      'close one',
    );
  });
});
