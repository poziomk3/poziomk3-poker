import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TopBar } from './TopBar';

vi.mock('@/shared/api', () => ({
  googleLoginUrl: (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`,
}));

describe('TopBar', () => {
  it('offers Google sign-in that comes back to the page you were on', () => {
    render(<TopBar user={null} returnTo="/account" tableCount={0} onSignOut={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?next=%2Faccount',
    );
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();
  });

  it('links a signed-in player to their account and lets them sign out', async () => {
    const onSignOut = vi.fn();
    render(
      <TopBar
        user={{ id: 'google:1', name: 'Alice', kind: 'google' }}
        returnTo="/"
        tableCount={0}
        onSignOut={onSignOut}
      />,
    );
    const account = screen.getByRole('link', { name: 'Your account' });
    expect(account).toHaveAttribute('href', '/account');
    expect(account).toHaveTextContent('Alice');
    expect(account).toHaveTextContent('Google');
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalled();
  });

  it('says a guest is a guest, and points the trainer link at its section', () => {
    render(
      <TopBar user={{ id: 'guest:1', name: 'Bob', kind: 'guest' }} returnTo="/" tableCount={0} onSignOut={vi.fn()} />,
    );
    expect(screen.getByRole('link', { name: 'Your account' })).toHaveTextContent('guest');
    expect(screen.getByRole('link', { name: /GTO trainer/ })).toHaveAttribute('href', '/#trainer');
  });

  it('links to your tables, with how many, only when there are some', () => {
    const { rerender } = render(<TopBar user={null} returnTo="/" tableCount={0} onSignOut={vi.fn()} />);
    expect(screen.queryByRole('link', { name: /Your tables/ })).not.toBeInTheDocument();
    rerender(<TopBar user={null} returnTo="/" tableCount={2} onSignOut={vi.fn()} />);
    const link = screen.getByRole('link', { name: /Your tables/ });
    expect(link).toHaveAttribute('href', '/#your-tables');
    expect(link).toHaveTextContent('2');
  });
});
