import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RangeStudy } from './RangeStudy';

afterEach(() => vi.unstubAllGlobals());

const open = async () => {
  render(<RangeStudy />);
  await screen.findByRole('group', { name: /Range chart: Small blind/ });
};
const stack = (n: number) =>
  fireEvent.change(screen.getByRole('slider', { name: 'Stack depth' }), { target: { value: String(n) } });
const panel = () => within(screen.getByRole('heading', { name: 'The range' }).closest('section, div')!);

describe('the range study page', () => {
  it('says it is loading, then shows the small blind chart with its legend', async () => {
    render(<RangeStudy />);
    expect(screen.getByText('Loading the ranges…')).toBeInTheDocument();
    await screen.findByRole('group', { name: /Range chart: Small blind/ });
    expect(screen.getByText(/10 big blinds/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /All tools/ })).toHaveAttribute('href', '/trainer');
    const legend = screen.getByRole('list', { name: '' });
    expect(within(legend).getByText('Fold')).toBeInTheDocument();
    expect(within(legend).getByText('Push')).toBeInTheDocument();
  });

  it('shows the best hands as pushed and the worst as folded', async () => {
    await open();
    expect(screen.getByRole('button', { name: 'AA: Push 100%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '72o: Fold 100%' })).toBeInTheDocument();
  });

  it('writes the range as text with its share, and the pushing range gets wider at short stacks', async () => {
    await open();
    const share = () => Number(/Push ([\d.]+)% of all hands/.exec(document.body.textContent!)![1]);
    const ten = share();
    expect(document.body.textContent).toMatch(/Always.*22\+, A2\+/);
    stack(3);
    expect(share()).toBeGreaterThan(ten);
    stack(20);
    expect(share()).toBeLessThan(ten);
  });

  it('switches to the big blind, whose action is a call', async () => {
    await open();
    await userEvent.click(screen.getByRole('radio', { name: 'Big blind, facing a push' }));
    expect(screen.getByRole('group', { name: /Range chart: Big blind/ })).toBeInTheDocument();
    expect(screen.getByText(/Call [\d.]+% of all hands/)).toBeInTheDocument();
    expect(screen.queryByText(/Push [\d.]+% of all hands/)).not.toBeInTheDocument();
  });

  it('asks for a hand, then gives each action its frequency and value', async () => {
    await open();
    expect(screen.getByText('Move over a hand, or press it, to see its numbers.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'AA: Push 100%' }));
    expect(screen.getByRole('heading', { name: 'AA' })).toBeInTheDocument();
    expect(screen.getByText(/Fold: 0% of the time, worth -0.5 big blinds/)).toBeInTheDocument();
    expect(screen.getByText(/Push: 100% of the time, worth \+\d/)).toBeInTheDocument();
  });

  it('lists a hand that is mixed under Sometimes', async () => {
    await open();
    await userEvent.click(screen.getByRole('radio', { name: 'Big blind, facing a push' }));
    stack(10);
    expect(screen.getByText('Sometimes')).toBeInTheDocument();
    expect(panel().getByText(/\b[2-9TJQKA]{2}[so]? \d+(\.\d)?%/)).toBeInTheDocument();
  });

  it('copies the always-range', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Copy the Push range' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^22\+, A2\+/));
    expect(await screen.findByRole('button', { name: 'Copy the Push range' })).toHaveTextContent('Copied');
  });

  it('says what is covered and what is left out', async () => {
    await open();
    expect(screen.getByText(/1 to 20 big blinds/)).toBeInTheDocument();
    expect(screen.getByText(/deeper stacks such as 100 big blinds/)).toBeInTheDocument();
  });
});
