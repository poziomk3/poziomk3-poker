import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionReview, HandReview } from '@poker/review';
import { ReviewToast } from './ReviewToast';

const decision = (over: Partial<DecisionReview> = {}): DecisionReview =>
  ({
    street: 'flop',
    verdict: 'mistake',
    evLoss: 1.2,
    headline: 'Calling lost about 1.2 bb',
    takeaway: 'You needed 25% but only had 18%.',
    ...over,
  }) as DecisionReview;

const review = (decisions: DecisionReview[], summary: HandReview['summary']): HandReview => ({
  hole: ['As', 'Kd'],
  decisions,
  showdown: null,
  summary,
});

const setup = (r: HandReview) => {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(<ReviewToast number={7} review={r} onOpen={onOpen} onClose={onClose} />);
  return { onOpen, onClose };
};

describe('ReviewToast', () => {
  it('gives the hand a grade, a count of verdicts and its key decision', () => {
    setup(
      review([decision(), decision({ verdict: 'good', headline: 'Fine' })], { good: 1, close: 0, mistake: 1, info: 0 }),
    );
    expect(screen.getByText('Hand #7 review')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('Mixed')).toBeInTheDocument();
    expect(screen.getByText('1 good')).toBeInTheDocument();
    expect(screen.getByText('1 mistake')).toBeInTheDocument();
    // The costly decision is the one shown, with what it means.
    expect(screen.getByText(/Calling lost about 1.2 bb/)).toBeInTheDocument();
    expect(screen.getByText('You needed 25% but only had 18%.')).toBeInTheDocument();
  });

  it('opens the full review when you click it, and goes away when dismissed', async () => {
    const { onOpen, onClose } = setup(review([decision()], { good: 0, close: 0, mistake: 1, info: 0 }));
    await userEvent.click(screen.getByRole('button', { name: 'Open the full hand review' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss review' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('says so when nothing in the hand could be rated', () => {
    setup(
      review([decision({ verdict: 'info', headline: 'A free check' })], { good: 0, close: 0, mistake: 0, info: 1 }),
    );
    expect(screen.getByText('–')).toBeInTheDocument();
    expect(screen.getByText('Nothing to rate')).toBeInTheDocument();
  });
});
