import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { HandRecordView } from '@poker/table';
import { History } from './History';

const hand = (number: number, over: Partial<HandRecordView> = {}): HandRecordView => ({
  number,
  blinds: { small: 10, big: 20 },
  players: [
    { name: 'Alice', stack: 940, cards: ['As', 'Ad'], you: true },
    { name: 'Bob', stack: 1060, cards: null, you: false },
  ],
  blindsPosted: [
    { player: 'Alice', kind: 'small', amount: 10 },
    { player: 'Bob', kind: 'big', amount: 20 },
  ],
  actions: [
    { street: 'preflop', player: 'Alice', action: 'raise', amount: 60, to: 60, allIn: false },
    { street: 'preflop', player: 'Bob', action: 'call', amount: 40, to: 60, allIn: false },
    { street: 'flop', player: 'Alice', action: 'check', amount: 0, to: 0, allIn: false },
    { street: 'flop', player: 'Bob', action: 'raise', amount: 50, to: 50, allIn: true },
    { street: 'flop', player: 'Alice', action: 'fold', amount: 0, to: 0, allIn: false },
  ],
  board: ['2c', '7d', '9h'],
  showdown: false,
  results: [{ player: 'Bob', amount: 130, handName: null }],
  ...over,
});

describe('History', () => {
  it('says when nothing has been played yet', () => {
    render(<History hands={[]} onClose={vi.fn()} />);
    expect(screen.getByText('No finished hands yet.')).toBeInTheDocument();
  });

  it('lists every hand with its winner, and opens only the latest', () => {
    render(<History hands={[hand(2), hand(1)]} onClose={vi.fn()} />);
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('#1')).toBeInTheDocument();
    const [first, second] = screen.getAllByRole('group');
    expect(first).toHaveAttribute('open');
    expect(second).not.toHaveAttribute('open');
  });

  it('words the betting street by street, telling a bet from a raise', () => {
    render(<History hands={[hand(1)]} onClose={vi.fn()} />);
    const body = within(screen.getByRole('group'));
    expect(body.getByText(/raises to 60/)).toBeInTheDocument(); // preflop: the big blind is already a bet
    expect(body.getByText(/calls 40/)).toBeInTheDocument();
    expect(body.getByText(/checks/)).toBeInTheDocument();
    expect(body.getByText(/bets 50/)).toBeInTheDocument(); // flop, nothing to call: a bet
    expect(body.getByText('all-in')).toBeInTheDocument();
    expect(body.getByText(/folds/)).toBeInTheDocument();
  });

  it('shows the blinds and the viewer as "you"', () => {
    render(<History hands={[hand(1)]} onClose={vi.fn()} />);
    expect(screen.getByText('(you)')).toBeInTheDocument();
    expect(screen.getByText('SB')).toBeInTheDocument();
    expect(screen.getByText('BB')).toBeInTheDocument();
  });

  it('closes', async () => {
    const onClose = vi.fn();
    render(<History hands={[]} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
