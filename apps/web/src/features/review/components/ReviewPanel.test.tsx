import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionReview, HandReview } from '@poker/review';
import { ReviewPanel } from './ReviewPanel';

const decision = (over: Partial<DecisionReview> = {}): DecisionReview => ({
  street: 'flop',
  board: ['2c', '7d', '9h'],
  hole: ['As', 'Kd'],
  position: 'BTN',
  action: { type: 'call', amount: 20, to: 20, allIn: false },
  pot: 60,
  toCall: 20,
  requiredEquity: 0.25,
  equity: 0.18,
  assumptions: [{ name: 'Bob', percent: 20, text: 'Bob: top 20% of hands' }],
  evCall: -1.2,
  evLoss: 1.2,
  verdict: 'mistake',
  headline: 'Calling lost about 1.2 bb',
  takeaway: 'You needed 25% but only had 18%.',
  stats: [{ label: 'Your equity', value: '18%', tone: 'bad' }],
  notes: ['Ranges are guesses'],
  ...over,
});

const review = (over: Partial<HandReview> = {}): HandReview => ({
  hole: ['As', 'Kd'],
  decisions: [decision()],
  showdown: null,
  summary: { good: 0, close: 0, mistake: 1, info: 0 },
  ...over,
});

const setup = (r = review()) => {
  const onClose = vi.fn();
  const onDisable = vi.fn();
  render(<ReviewPanel number={4} review={r} onClose={onClose} onDisable={onDisable} />);
  return { onClose, onDisable };
};

describe('ReviewPanel', () => {
  it('titles the hand and sums up the verdicts', () => {
    setup(review({ summary: { good: 2, close: 1, mistake: 3, info: 0 } }));
    expect(screen.getByText('Hand #4 review')).toBeInTheDocument();
    expect(screen.getByText('2 good')).toBeInTheDocument();
    expect(screen.getByText('1 close')).toBeInTheDocument();
    expect(screen.getByText('3 mistakes')).toBeInTheDocument();
  });

  it('is clear that this is a math check and not solver output', () => {
    setup();
    expect(screen.getByText('Math check')).toBeInTheDocument();
  });

  it('shows each decision with its verdict, numbers and takeaway', () => {
    setup();
    expect(screen.getByText('Mistake')).toBeInTheDocument();
    expect(screen.getByText('You called 20')).toBeInTheDocument();
    expect(screen.getByText('Calling lost about 1.2 bb')).toBeInTheDocument();
    expect(screen.getByText('Your equity')).toBeInTheDocument();
    expect(screen.getByText('You needed 25% but only had 18%.')).toBeInTheDocument();
  });

  it('keeps the method collapsed until asked', async () => {
    setup();
    expect(screen.queryByText('Bob: top 20% of hands')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Show how this was estimated/ }));
    expect(screen.getByText('Bob: top 20% of hands')).toBeInTheDocument();
    expect(screen.getByText('Ranges are guesses')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Hide how this was estimated/ }));
    expect(screen.queryByText('Ranges are guesses')).not.toBeInTheDocument();
  });

  it('says so when you made no decisions', () => {
    setup(review({ decisions: [], summary: { good: 0, close: 0, mistake: 0, info: 0 } }));
    expect(screen.getByText('You made no decisions in this hand.')).toBeInTheDocument();
  });

  it('shows what opponents held at showdown and how your equity moved', () => {
    setup(
      review({
        showdown: {
          opponents: [{ name: 'Bob', cards: ['Qs', 'Qd'], handName: 'Pair', startingHand: 'QQ', topPercent: 3 }],
          equityByStreet: [
            { street: 'preflop', equity: 0.64 },
            { street: 'river', equity: 0 },
          ],
        },
      }),
    );
    expect(screen.getByText('Showdown')).toBeInTheDocument();
    expect(screen.getByText(/QQ, a top 3% hand/)).toBeInTheDocument();
    expect(screen.getByText('64%')).toBeInTheDocument();
    expect(screen.getByText('River')).toBeInTheDocument();
  });

  it('can be turned off or closed', async () => {
    const { onClose, onDisable } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Turn off' }));
    expect(onDisable).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
