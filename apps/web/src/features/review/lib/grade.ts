import type { DecisionReview, HandReview } from '@poker/review';

export type GradeTone = 'good' | 'close' | 'mistake' | 'none';

export interface Grade {
  /** 0-100, or null when no decision in the hand could be rated (everything was informational). */
  score: number | null;
  /** Which word describes the score; the screen turns it into text. */
  id: 'none' | 'clean' | 'solid' | 'mixed' | 'costly';
  tone: GradeTone;
  /** The decision that matters most for a quick look: the worst one, or else the last good one. */
  key: DecisionReview | null;
}

const RANK = { mistake: 0, close: 1, good: 2, info: 3 } as const;

/**
 * A quick grade for a hand: the share of rated decisions that were right, counting a close call as half.
 * It is only a summary of the math check; the details stay in the review panel.
 */
export function gradeReview(review: HandReview): Grade {
  const { good, close, mistake } = review.summary;
  const rated = good + close + mistake;
  const rateable = review.decisions.filter((d) => d.verdict !== 'info');
  const key =
    [...rateable].sort((a, b) => RANK[a.verdict] - RANK[b.verdict] || b.evLoss - a.evLoss).at(0) ??
    review.decisions.at(-1) ??
    null;
  if (rated === 0) return { score: null, id: 'none', tone: 'none', key };
  const score = Math.round(((good + 0.5 * close) / rated) * 100);
  if (score >= 90) return { score, id: 'clean', tone: 'good', key };
  if (score >= 70) return { score, id: 'solid', tone: 'good', key };
  if (score >= 40) return { score, id: 'mixed', tone: 'close', key };
  return { score, id: 'costly', tone: 'mistake', key };
}
