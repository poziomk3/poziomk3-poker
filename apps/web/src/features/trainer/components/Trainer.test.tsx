import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Trainer } from './Trainer';

describe('the trainer hub', () => {
  it('links the tools that are open and marks the rest as soon', () => {
    render(<Trainer tool={null} />);
    expect(screen.getByRole('heading', { name: 'GTO trainer' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bet-sizing maths/ })).toHaveAttribute('href', '/trainer/math');
    expect(screen.getByRole('link', { name: /Equity calculator/ })).toHaveAttribute('href', '/trainer/equity');
    expect(screen.getByRole('link', { name: /Push\/fold charts/ })).toHaveAttribute('href', '/trainer/pushfold');
    expect(screen.getByRole('link', { name: /Drills/ })).toHaveAttribute('href', '/trainer/drills');
    expect(screen.getByRole('link', { name: /Range study/ })).toHaveAttribute('href', '/trainer/ranges');
    for (const name of ['Hand import']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: new RegExp(name) })).not.toBeInTheDocument();
    }
    expect(screen.getAllByText('Soon')).toHaveLength(1);
  });
});

describe('the bet-sizing maths page', () => {
  // The label of a result also appears as a heading in the formula guide, so look at the result list only.
  const stat = (name: string) => within(screen.getByText(name, { selector: 'dt' }).closest('div')!);

  it('starts with a pot of 100 and a bet of 66 and shows the numbers', () => {
    render(<Trainer tool="math" />);
    expect(screen.getByText('66% of the pot')).toBeInTheDocument();
    expect(stat('Equity needed to call').getByText('28.4%')).toBeInTheDocument();
    expect(stat('Minimum defence').getByText('60.2%')).toBeInTheDocument();
    expect(stat('Bluff break-even').getByText('39.8%')).toBeInTheDocument();
    expect(stat('Pot odds').getByText('2.52 to 1')).toBeInTheDocument();
  });

  it('recalculates as you type', async () => {
    render(<Trainer tool="math" />);
    const bet = screen.getByLabelText('Bet');
    await userEvent.clear(bet);
    await userEvent.type(bet, '100');
    expect(stat('Equity needed to call').getByText('33.3%')).toBeInTheDocument();
    expect(stat('Minimum defence').getByText('50%')).toBeInTheDocument();
  });

  it('only shows the stack-to-pot ratio once a stack is typed', async () => {
    render(<Trainer tool="math" />);
    expect(screen.queryByText('Stack-to-pot ratio', { selector: 'dt' })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Effective stack (optional)'), '450');
    expect(stat('Stack-to-pot ratio').getByText('4.5')).toBeInTheDocument();
  });

  it('asks for numbers instead of showing nonsense', async () => {
    render(<Trainer tool="math" />);
    await userEvent.clear(screen.getByLabelText('Bet'));
    expect(screen.getByText('Enter a pot and a bet to see the numbers.')).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Pot before the bet'));
    await userEvent.type(screen.getByLabelText('Pot before the bet'), 'abc');
    expect(screen.getByText('Enter a pot and a bet to see the numbers.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('lists the common bet sizes and marks the one you typed', async () => {
    render(<Trainer tool="math" />);
    const bet = screen.getByLabelText('Bet');
    await userEvent.clear(bet);
    await userEvent.type(bet, '50');
    const row = screen.getByRole('row', { name: /^50%/ });
    // 25% is both the equity a half-pot bet needs and the share of bluffs it supports.
    expect(within(row).getAllByText('25%')).toHaveLength(2);
    expect(row.className).toMatch(/on/);
    expect(screen.getAllByRole('row')).toHaveLength(9);
  });

  it('writes out the formulas and links back to the hub', () => {
    render(<Trainer tool="math" />);
    // The equity a call needs and the share of bluffs are the same formula.
    expect(screen.getAllByText('B ÷ (P + 2B)', { selector: 'code' })).toHaveLength(2);
    expect(screen.getByText('P ÷ (P + B)', { selector: 'code' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /All tools/ })).toHaveAttribute('href', '/trainer');
  });
});
