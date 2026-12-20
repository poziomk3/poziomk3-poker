import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Home } from './Home';

vi.mock('@/shared/api', () => ({
  googleLoginUrl: (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`,
  createTable: vi.fn(),
  tableExists: vi.fn(),
  useErrorText: () => (e: unknown) => (e instanceof Error ? e.message : 'error'),
}));

describe('Home', () => {
  it('has a section for every link the top bar and footer point to', () => {
    const { container } = render(<Home user={null} />);
    for (const id of ['play', 'how-it-works', 'features', 'trainer', 'faq']) {
      expect(container.querySelector(`section#${id}`), id).not.toBeNull();
    }
  });

  it('says plainly which part of the GTO trainer is open, and links to it', () => {
    render(<Home user={null} />);
    const trainer = screen.getByRole('region', { name: /GTO trainer/ });
    expect(within(trainer).getByText(/maths tools are open/)).toBeInTheDocument();
    expect(within(trainer).getByText('In progress')).toBeInTheDocument();
    expect(within(trainer).getByRole('link', { name: 'Open the trainer' })).toHaveAttribute('href', '/trainer');
  });

  it('draws the whole chart of 169 starting hands in the illustration', () => {
    render(<Home user={null} />);
    const chart = screen.getByRole('img', { name: /chart of starting hands/ });
    expect(chart.children).toHaveLength(169);
  });

  it('answers the money question first', () => {
    render(<Home user={null} />);
    const faq = screen.getByRole('region', { name: 'Quick answers.' });
    expect(within(faq).getAllByText(/\?$/)[0]).toHaveTextContent('Is this real money?');
  });
});
