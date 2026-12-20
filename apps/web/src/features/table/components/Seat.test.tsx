import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeSeat } from '@/test/fixtures';
import { Seat } from './Seat';

const base = { handNumber: 1, active: false, mine: false, winner: 0, board: [], showBadge: true, timer: null };

describe('Seat', () => {
  it('shows the player name and stack', () => {
    render(<Seat {...base} seat={makeSeat(1, { stack: 450 })} />);
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText((450).toLocaleString())).toBeInTheDocument();
  });

  it('labels the last action', () => {
    const last = (action: 'fold' | 'check' | 'call' | 'raise', extra = {}) => ({
      action,
      amount: 20,
      to: 60,
      allIn: false,
      ...extra,
    });
    const { rerender } = render(<Seat {...base} seat={makeSeat(1, { lastAction: last('raise') })} />);
    expect(screen.getByText('Raise 60')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('call') })} />);
    expect(screen.getByText('Call 20')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('check') })} />);
    expect(screen.getByText('Check')).toBeInTheDocument();
    rerender(<Seat {...base} seat={makeSeat(1, { lastAction: last('raise', { allIn: true }) })} />);
    expect(screen.getByText('All-in')).toBeInTheDocument();
  });

  it('hides action badges after the hand but keeps a fold', () => {
    const { rerender } = render(
      <Seat
        {...base}
        showBadge={false}
        seat={makeSeat(1, { lastAction: { action: 'call', amount: 20, to: 20, allIn: false } })}
      />,
    );
    expect(screen.queryByText('Call 20')).not.toBeInTheDocument();
    rerender(
      <Seat
        {...base}
        showBadge={false}
        seat={makeSeat(1, { lastAction: { action: 'fold', amount: 0, to: 0, allIn: false } })}
      />,
    );
    expect(screen.getByText('Fold')).toBeInTheDocument();
  });

  it('shows ALL-IN instead of the stack, and a winner amount', () => {
    render(<Seat {...base} winner={120} seat={makeSeat(1, { allIn: true, stack: 0 })} />);
    expect(screen.getByText('ALL-IN')).toBeInTheDocument();
    expect(screen.getByText(`+${(120).toLocaleString()}`)).toBeInTheDocument();
  });

  it('tells you what you currently hold, but never describes someone else', () => {
    const { rerender } = render(<Seat {...base} mine seat={makeSeat(0, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.getByText('Pair')).toBeInTheDocument();
    rerender(<Seat {...base} mine={false} seat={makeSeat(1, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
  });

  it('stops describing your hand once you fold or the hand is over', () => {
    const { rerender } = render(<Seat {...base} mine seat={makeSeat(0, { cards: ['Ks', 'Kd'], folded: true })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
    rerender(<Seat {...base} mine showBadge={false} seat={makeSeat(0, { cards: ['Ks', 'Kd'] })} />);
    expect(screen.queryByText('Pair')).not.toBeInTheDocument();
  });

  it('flags a disconnected player and shows a made hand name at showdown', () => {
    render(<Seat {...base} seat={makeSeat(1, { connected: false, handName: 'Flush' })} />);
    expect(screen.getByTitle('Disconnected')).toBeInTheDocument();
    expect(screen.getByText('Flush')).toBeInTheDocument();
  });

  it('holds the cards below the name for seats in the top half of the table', () => {
    const { container, rerender } = render(<Seat {...base} seat={makeSeat(1)} />);
    expect(container.firstElementChild).not.toHaveClass('below');
    rerender(<Seat {...base} below seat={makeSeat(1)} />);
    expect(container.firstElementChild).toHaveClass('below');
  });

  it('shows the initial of a player without a picture', () => {
    render(<Seat {...base} seat={makeSeat(1)} />);
    expect(screen.getByText('B')).toBeInTheDocument();
  });
});
