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

  it('says plainly that the GTO trainer is not available yet', () => {
    render(<Home user={null} />);
    const trainer = screen.getByRole('region', { name: /GTO trainer/ });
    expect(within(trainer).getByText(/not available yet/)).toBeInTheDocument();
    expect(within(trainer).getByText('Coming soon')).toBeInTheDocument();
    expect(within(trainer).queryByRole('link', { name: /start/i })).not.toBeInTheDocument();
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
