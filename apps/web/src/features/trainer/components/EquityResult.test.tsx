import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { EquityState } from '../hooks/useEquity';
import { EquityResult } from './EquityResult';

const result = { equity: 0.6, samples: 40000, margin: 0.004 };
const states: [string, EquityState, boolean][] = [
  ['idle with nothing picked', { status: 'idle' }, true],
  ['impossible', { status: 'impossible' }, false],
  ['running', { status: 'running', result }, false],
  ['done', { status: 'done', result }, false],
];

describe('EquityResult', () => {
  it.each(states)('has the same parts when %s, so the page below never jumps', (_name, state, needInput) => {
    const { container } = render(<EquityResult state={state} needInput={needInput} />);
    const panel = container.firstElementChild!;
    expect([...panel.children].map((c) => c.tagName)).toEqual(['H2', 'DIV', 'P']);
  });

  it('shows the split and how exact it is when done', () => {
    render(<EquityResult state={{ status: 'done', result }} needInput={false} />);
    expect(screen.getByText('You 60%')).toBeInTheDocument();
    expect(screen.getByText('Opponent 40%')).toBeInTheDocument();
    expect(screen.getByText('Accurate to about ±0.4% after 40,000 deals.')).toBeInTheDocument();
  });

  it('says it is still working while it runs', () => {
    render(<EquityResult state={{ status: 'running', result }} needInput={false} />);
    expect(screen.getByText('Working it out…')).toBeInTheDocument();
  });

  it('asks for input first, even when an old result is around', () => {
    render(<EquityResult state={{ status: 'done', result }} needInput />);
    expect(screen.getByText('Pick two cards, or at least one hand, for each player.')).toBeInTheDocument();
    expect(screen.queryByText('You 60%')).not.toBeInTheDocument();
  });

  it('explains an impossible matchup as an error', () => {
    render(<EquityResult state={{ status: 'impossible' }} needInput={false} />);
    expect(screen.getByText(/cannot be dealt together/)).toHaveClass('u-error');
  });

  it('shows a plain working message before the first piece arrives', () => {
    render(<EquityResult state={{ status: 'idle' }} needInput={false} />);
    expect(screen.getByText('Working it out…')).toBeInTheDocument();
  });
});
