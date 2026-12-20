import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DealBand } from './DealBand';

describe('DealBand', () => {
  it('invites you to start a table, with the way to do it', () => {
    render(<DealBand />);
    expect(screen.getByRole('heading', { name: 'Your seat is waiting.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a table' })).toHaveAttribute('href', '/#play');
  });

  it('keeps its decorations out of the reading order', () => {
    const { container } = render(<DealBand />);
    const decorations = container.querySelectorAll('[aria-hidden="true"]');
    expect(decorations.length).toBeGreaterThanOrEqual(4);
    for (const d of decorations) expect(d).not.toHaveTextContent(/\w/);
  });
});
