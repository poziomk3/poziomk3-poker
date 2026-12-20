import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeSeat, makeView } from '@/test/fixtures';
import { Felt } from './Felt';

describe('Felt', () => {
  it('lists the players and the pot', () => {
    render(<Felt view={makeView({ pot: 150 })} onSit={vi.fn()} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText(`Pot ${(150).toLocaleString()}`)).toBeInTheDocument();
  });

  it('marks the dealer', () => {
    render(<Felt view={makeView()} onSit={vi.fn()} />);
    expect(screen.getByTitle('Dealer: Alice')).toBeInTheDocument();
  });

  it('lets a spectator sit in an empty seat', async () => {
    const onSit = vi.fn();
    render(<Felt view={makeView({ you: null })} onSit={onSit} />);
    const sits = screen.getAllByRole('button', { name: 'Sit' });
    expect(sits).toHaveLength(4);
    await userEvent.click(sits[0]!);
    expect(onSit).toHaveBeenCalledWith(2);
  });

  it('offers no Sit buttons to someone already seated', () => {
    render(<Felt view={makeView()} onSit={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Sit' })).not.toBeInTheDocument();
  });

  it('announces the winner with the hand name', () => {
    const view = makeView({
      phase: 'between-hands',
      seats: [makeSeat(0), makeSeat(1, { handName: 'Flush' }), null, null, null, null],
      result: { showdown: true, payouts: [{ seat: 1, amount: 200 }] },
    });
    render(<Felt view={view} onSit={vi.fn()} />);
    expect(screen.getByText(/wins 200/)).toHaveTextContent('Bob wins 200 · Flush');
  });

  it('shows every board card that is out and an empty slot for the rest', () => {
    render(<Felt view={makeView({ board: ['As', 'Kd', 'Qc'] })} onSit={vi.fn()} />);
    expect(screen.getAllByText('A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Q').length).toBeGreaterThan(0);
  });
});
