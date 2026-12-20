import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Drills } from './Drills';

const waitForHand = () => screen.findByRole('button', { name: /^(Push|Call)/ });
const open = async () => {
  render(<Drills />);
  await waitForHand();
};
// The score list also has a "Correct" label, so look for the verdict among the headings.
const verdictText = () => screen.getByRole('heading', { name: /^(Correct|Both are fine here|Mistake:)/ });

describe('the push/fold drills', () => {
  it('say they are loading, then deal a hand with the choices', async () => {
    render(<Drills />);
    expect(screen.getByText('Loading the charts…')).toBeInTheDocument();
    await waitForHand();
    expect(screen.getByRole('button', { name: /^Fold/ })).toBeEnabled();
    expect(screen.getByText(/You are the (small|big) blind with/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /All tools/ })).toHaveAttribute('href', '/trainer');
  });

  it('shows the verdict and the score after a choice, and locks the buttons', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: /^Fold/ }));
    expect(verdictText()).toBeInTheDocument();
    expect(screen.getByText(/of the time at this stack/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Fold/ })).toBeDisabled();
    const hands = screen.getByText('Hands').nextElementSibling!;
    expect(hands).toHaveTextContent('1');
  });

  it('answers from the keyboard and moves on with N', async () => {
    await open();
    await userEvent.keyboard('f');
    expect(verdictText()).toBeInTheDocument();
    await userEvent.keyboard('n');
    expect(screen.queryByText(/of the time at this stack/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Fold/ })).toBeEnabled();
  });

  it('puts the next button in focus so Enter goes on', async () => {
    await open();
    await userEvent.keyboard('f');
    const next = screen.getByRole('button', { name: /^Next hand/ });
    expect(next).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByText(/of the time at this stack/)).not.toBeInTheDocument();
    // Enter must not skip a hand: only one hand has been answered.
    expect(screen.getByText('Hands').nextElementSibling).toHaveTextContent('1');
  });

  it('keeps to the seat chosen', async () => {
    await open();
    await userEvent.click(screen.getByRole('radio', { name: 'Big blind' }));
    for (let i = 0; i < 5; i++) {
      expect(screen.getByText(/You are the big blind with/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Call/ })).toBeInTheDocument();
      await userEvent.keyboard('f');
      await userEvent.keyboard('n');
    }
  });

  it('starts over with a clean score', async () => {
    await open();
    await userEvent.keyboard('f');
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByText('Hands').nextElementSibling).toHaveTextContent('0');
    expect(screen.getByText('Correct').nextElementSibling).toHaveTextContent('–');
  });

  it('adds up the mistakes in big blinds', async () => {
    await open();
    // Fold every hand until one costs something; with random hands that happens within a few.
    const mistake = () => screen.queryByRole('heading', { name: /^Mistake:/ });
    for (let i = 0; i < 40 && !mistake(); i++) {
      await userEvent.keyboard('f');
      if (!mistake()) await userEvent.keyboard('n');
    }
    expect(mistake()).toHaveTextContent(/Mistake: it cost/);
    expect(Number(screen.getByText('Big blinds lost').nextElementSibling!.textContent)).toBeGreaterThan(0);
  });
});
