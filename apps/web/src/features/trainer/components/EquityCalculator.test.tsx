import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EquityCalculator } from './EquityCalculator';

// A few thousand deals are plenty to check the page, and keep the tests quick.
const setup = () => render(<EquityCalculator deals={5000} />);
const you = () => screen.getByRole('heading', { name: 'You' }).closest('section')!;
const opponent = () => screen.getByRole('heading', { name: 'Opponent' }).closest('section')!;
const board = () => screen.getByRole('heading', { name: 'Board' }).closest('section')!;
const done = () => screen.findByText(/Accurate to about/);
const youShare = () => {
  const bar = screen.getByRole('img', { name: /Your equity/ });
  return Number(/Your equity ([\d.]+)%/.exec(bar.getAttribute('aria-label')!)![1]);
};

describe('the equity calculator', () => {
  it('starts with a hand against a range and works out who is ahead', async () => {
    setup();
    await done();
    // Ace-king suited is a little behind a tight range of big pairs and big aces.
    expect(youShare()).toBeGreaterThan(35);
    expect(youShare()).toBeLessThan(50);
    expect(within(you()).getByRole('button', { name: 'Remove Ah' })).toBeInTheDocument();
    expect(within(opponent()).getByLabelText('Type a range')).toHaveValue('TT+, AQs+, AKo');
    expect(screen.getByRole('link', { name: /All tools/ })).toHaveAttribute('href', '/trainer');
  });

  it('changes the answer when a card is taken away, and asks for it back', async () => {
    setup();
    await done();
    await userEvent.click(within(you()).getByRole('button', { name: 'Remove Kh' }));
    expect(screen.getByText('Pick two cards, or at least one hand, for each player.')).toBeInTheDocument();
    expect(screen.queryByText(/Accurate to about/)).not.toBeInTheDocument();
    await userEvent.click(within(you()).getByRole('button', { name: 'Pick a card' }));
    await userEvent.click(screen.getByRole('button', { name: 'As' }));
    // The picker closes by itself once the hand is full.
    expect(screen.queryByRole('group', { name: 'Cards' })).not.toBeInTheDocument();
    await done();
    expect(youShare()).toBeGreaterThan(25);
  });

  it('greys out cards that are already in use', async () => {
    setup();
    await userEvent.click(within(board()).getAllByRole('button', { name: 'Pick a card' })[0]!);
    expect(screen.getByRole('button', { name: 'Ah' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Kh' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Qh' })).toBeEnabled();
  });

  it('asks for a whole flop and works with one', async () => {
    setup();
    const cards = ['Qs', 'Jd', '2c'];
    await userEvent.click(within(board()).getAllByRole('button', { name: 'Pick a card' })[0]!);
    await userEvent.click(screen.getByRole('button', { name: cards[0]! }));
    expect(screen.getByText('Add all three flop cards, or clear the board, to see the odds.')).toBeInTheDocument();
    for (const c of cards.slice(1)) await userEvent.click(screen.getByRole('button', { name: c }));
    expect(screen.queryByText(/Add all three flop cards/)).not.toBeInTheDocument();
    await done();
    await userEvent.click(screen.getByRole('button', { name: 'Clear board' }));
    expect(within(board()).getAllByRole('button', { name: 'Pick a card' })).toHaveLength(5);
  });

  it('edits a range as text, and shows hands it cannot read', async () => {
    setup();
    const box = within(opponent()).getByLabelText('Type a range');
    await userEvent.clear(box);
    await userEvent.type(box, 'KK, nonsense');
    expect(screen.getByText('Could not read: nonsense')).toBeInTheDocument();
    expect(within(opponent()).getByText(/6 hands, 0.5% of all starting hands/)).toBeInTheDocument();
    expect(within(opponent()).getByRole('button', { name: 'KK' })).toHaveAttribute('aria-pressed', 'true');
    await done();
    expect(youShare()).toBeGreaterThan(25);
  });

  it('keeps the grid and the text in step', async () => {
    setup();
    await userEvent.click(within(opponent()).getByRole('button', { name: 'Clear' }));
    await userEvent.click(within(opponent()).getByRole('button', { name: 'AA' }));
    await userEvent.click(within(opponent()).getByRole('button', { name: 'KK' }));
    expect(within(opponent()).getByLabelText('Type a range')).toHaveValue('KK+');
    await userEvent.click(within(opponent()).getByRole('button', { name: 'Top 10%' }));
    // The best tenth of all hands starts with the pairs from sixes up.
    expect((within(opponent()).getByLabelText('Type a range') as HTMLInputElement).value).toContain('66+');
    await userEvent.click(within(opponent()).getByRole('button', { name: 'Any hand' }));
    expect(within(opponent()).getByText(/1,326 hands, 100% of all starting hands/)).toBeInTheDocument();
  });

  it('lets both players be ranges', async () => {
    setup();
    await userEvent.click(within(you()).getByRole('radio', { name: 'Range' }));
    expect(within(you()).getByLabelText('Type a range')).toHaveValue('AKs');
    await done();
    expect(youShare()).toBeGreaterThan(30);
  });

  it('asks for a hand when a range is emptied', async () => {
    setup();
    await userEvent.click(within(opponent()).getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('Pick two cards, or at least one hand, for each player.')).toBeInTheDocument();
  });

  it('says so when the two sides cannot be dealt together', async () => {
    setup();
    // The opponent's range is aces only, and the board holds three of them plus the hero's own ace of hearts.
    await userEvent.click(within(you()).getByRole('radio', { name: 'Range' }));
    const mine = within(you()).getByLabelText('Type a range');
    await userEvent.clear(mine);
    await userEvent.type(mine, 'AA');
    const theirs = within(opponent()).getByLabelText('Type a range');
    await userEvent.clear(theirs);
    await userEvent.type(theirs, 'AA');
    for (const [i, c] of ['Ah', 'Ad', 'As'].entries()) {
      await userEvent.click(within(board()).getAllByRole('button', { name: 'Pick a card' })[i === 0 ? 0 : 0]!);
      await userEvent.click(screen.getByRole('button', { name: c }));
    }
    await screen.findByText(/These cannot be dealt together/);
  });
});
