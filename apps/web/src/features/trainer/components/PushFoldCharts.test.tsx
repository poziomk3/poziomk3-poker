import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PushFoldCharts } from './PushFoldCharts';

const open = async () => {
  render(<PushFoldCharts />);
  await screen.findByRole('group', { name: /small blind pushes/ });
};
const stack = (n: number) =>
  fireEvent.change(screen.getByRole('slider', { name: 'Stack depth' }), { target: { value: String(n) } });
const summary = () => /Pushes ([\d.]+)% of all hands/.exec(screen.getByText(/of all hands/).textContent!)![1]!;

describe('the push/fold charts', () => {
  it('say they are loading, then show the small blind chart at ten big blinds', async () => {
    render(<PushFoldCharts />);
    expect(screen.getByText('Loading the charts…')).toBeInTheDocument();
    await screen.findByRole('group', { name: /small blind pushes/ });
    expect(screen.getByText(/10 big blinds/)).toBeInTheDocument();
    expect(
      screen.getAllByRole('button').filter((b) => /, \d+%$/.test(b.getAttribute('aria-label') ?? '')),
    ).toHaveLength(169);
    // At ten big blinds the small blind shoves a bit over half of all hands.
    expect(Number(summary())).toBeGreaterThan(55);
    expect(Number(summary())).toBeLessThan(62);
  });

  it('shows the best hands as always pushed and the worst as always folded', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'AA, 100%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '72o, 0%' })).toBeInTheDocument();
  });

  it('pushes fewer hands as the stack gets deeper', async () => {
    await open();
    const ten = Number(summary());
    stack(20);
    expect(Number(summary())).toBeLessThan(ten);
    stack(2);
    expect(Number(summary())).toBeGreaterThan(ten);
    expect(screen.getByText(/2 big blinds/)).toBeInTheDocument();
  });

  it('switches to the big blind chart, which calls fewer hands than the small blind pushes', async () => {
    await open();
    const pushes = Number(summary());
    await userEvent.click(screen.getByRole('radio', { name: 'Big blind: call or fold' }));
    const calls = Number(
      /Calls ([\d.]+)% of all hands/.exec(screen.getByText(/Calls .* of all hands/).textContent!)![1],
    );
    expect(calls).toBeLessThan(pushes);
    expect(screen.getByRole('group', { name: /big blind calls/ })).toBeInTheDocument();
  });

  it('asks for a hand, then explains it', async () => {
    await open();
    expect(screen.getByText('Move over a hand, or press it, to see its numbers.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'AA, 100%' }));
    expect(screen.getByRole('heading', { name: 'AA: push 100% of the time' })).toBeInTheDocument();
    expect(screen.getByText('Always push it.')).toBeInTheDocument();
    expect(screen.getByText(/Pushing earns \+\d/)).toBeInTheDocument();
    expect(screen.getByText('Folding earns -0.5.')).toBeInTheDocument();
  });

  it('shows what a hand that should be folded costs', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: '72o, 0%' }));
    expect(screen.getByText('Always fold it.')).toBeInTheDocument();
    expect(screen.getByText(/Pushing earns -\d/)).toBeInTheDocument();
  });

  it('explains a mixed hand as indifference', async () => {
    await open();
    // At ten big blinds the big blind has a hand it calls only about half the time.
    await userEvent.click(screen.getByRole('radio', { name: 'Big blind: call or fold' }));
    const labels = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? '');
    const mixed = labels.find((l) => {
      const share = Number(/, (\d+)%$/.exec(l)?.[1] ?? NaN);
      return share >= 20 && share <= 80;
    });
    expect(mixed).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: mixed! }));
    expect(screen.getByText(/A mix: calling and folding are worth the same/)).toBeInTheDocument();
    expect(screen.getByText('Folding earns -1.')).toBeInTheDocument();
  });

  it('says what the charts assume, and links back', async () => {
    await open();
    expect(screen.getByText(/ICM/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /All tools/ })).toHaveAttribute('href', '/trainer');
  });
});
