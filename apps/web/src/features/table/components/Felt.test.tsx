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

  it('shows the whole pot as a number, but only chips outside bets as a pile', () => {
    const inMiddle = (container: HTMLElement) => container.querySelectorAll('.potArea .chip').length;
    // Everything in the pot is still in front of the players as bets: nothing in the middle yet.
    const bets = makeView({
      pot: 30,
      seats: [makeSeat(0, { bet: 10, isButton: true }), makeSeat(1, { bet: 20 }), null, null, null, null],
    });
    const first = render(<Felt view={bets} onSit={vi.fn()} />);
    expect(screen.getByText(`Pot ${(30).toLocaleString()}`)).toBeInTheDocument();
    expect(inMiddle(first.container)).toBe(0);
    first.unmount();

    // 130 in the pot, 30 of it still a bet: the 100 already collected is the pile.
    const later = render(<Felt view={{ ...bets, pot: 130 }} onSit={vi.fn()} />);
    expect(screen.getByText(`Pot ${(130).toLocaleString()}`)).toBeInTheDocument();
    expect(inMiddle(later.container)).toBe(1);
  });

  describe('showing your cards after the hand', () => {
    const between = (me = {}) =>
      makeView({
        phase: 'between-hands',
        seats: [makeSeat(0, { cards: ['As', 'Kd'], ...me }), makeSeat(1), null, null, null, null],
      });

    it('puts the buttons on your own seat only, and they send what you pick', async () => {
      const onShow = vi.fn();
      render(<Felt view={between()} onSit={vi.fn()} onShow={onShow} />);
      expect(screen.getAllByRole('group', { name: 'Show your cards' })).toHaveLength(1);
      await userEvent.click(screen.getByRole('button', { name: 'Left' }));
      expect(onShow).toHaveBeenCalledWith([0]);
    });

    it('offers nothing while the hand is running, once both cards are shown, or to someone who folded out', () => {
      const none = () => screen.queryByRole('group', { name: 'Show your cards' });
      const { rerender } = render(<Felt view={makeView()} onSit={vi.fn()} onShow={vi.fn()} />);
      expect(none()).toBeNull();
      rerender(<Felt view={between({ shown: [0, 1] })} onSit={vi.fn()} onShow={vi.fn()} />);
      expect(none()).toBeNull();
      rerender(<Felt view={between({ inHand: false })} onSit={vi.fn()} onShow={vi.fn()} />);
      expect(none()).toBeNull();
    });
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

  it('shows every board card that is out, and keeps the rest of the row invisible', () => {
    const { container } = render(<Felt view={makeView({ board: ['As', 'Kd', 'Qc'] })} onSit={vi.fn()} />);
    const slots = container.querySelectorAll('.empty');
    expect(slots).toHaveLength(2);
    slots.forEach((slot) => expect(slot).toBeEmptyDOMElement());
    expect(screen.getAllByText('A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Q').length).toBeGreaterThan(0);
  });
});
