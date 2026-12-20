import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeWebSocket } from '@/test/fakeWebSocket';
import { App } from './App';

const api = vi.hoisted(() => ({
  getMe: vi.fn(),
  logout: vi.fn(),
  guestLogin: vi.fn(),
  getProfile: vi.fn(),
  createTable: vi.fn(),
  tableExists: vi.fn(),
  useErrorText: () => (e: unknown) => (e instanceof Error ? e.message : 'error'),
  googleLoginUrl: (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`,
}));
vi.mock('@/shared/api', () => api);
vi.mock('@/shared/audio', () => ({
  isMuted: () => false,
  setMuted: vi.fn(),
  getVolume: () => 1,
  setVolume: vi.fn(),
  armAudioUnlock: () => () => {},
  sounds: new Proxy({}, { get: () => vi.fn() }),
  synth: { tone: vi.fn(), noise: vi.fn() },
}));

const google = { id: 'u1', name: 'Alice', kind: 'google' as const };
const goTo = (path: string) => window.history.pushState(null, '', path);

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  api.tableExists.mockResolvedValue(false); // pages that navigate to /t/... look the code up
  FakeWebSocket.install();
  goTo('/');
});

describe('App', () => {
  it('shows the home page to a signed-out visitor, who must sign in to create a table', async () => {
    api.getMe.mockResolvedValue(null);
    render(<App />);
    expect(await screen.findByText('Poker night, no setup.')).toBeInTheDocument();
    expect(screen.getByText('Creating a table requires signing in with Google.')).toBeInTheDocument();
    // Once in the top bar and once where the table is created: both come back to this page.
    const links = screen.getAllByRole('link', { name: 'Sign in with Google' });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute('href', '/api/auth/google?next=%2F');
  });

  it('lets a Google user create a table with their settings', async () => {
    api.getMe.mockResolvedValue(google);
    api.createTable.mockResolvedValue('ZZ9PLA');
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create table' }));
    expect(api.createTable).toHaveBeenCalledWith({
      maxSeats: 6,
      startingStack: 200,
      blinds: { small: 1, big: 2 },
      turnSeconds: 30,
      rebuys: { mode: 'limited', max: 2 },
    });
    expect(window.location.pathname).toBe('/t/ZZ9PLA');
  });

  it('shows the error when creating a table fails', async () => {
    api.getMe.mockResolvedValue(google);
    api.createTable.mockRejectedValue(new Error('too many tables'));
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create table' }));
    expect(await screen.findByText('too many tables')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create table' })).toBeEnabled();
  });

  it('joins a table by its six-character code', async () => {
    api.getMe.mockResolvedValue(null);
    render(<App />);
    const join = await screen.findByRole('button', { name: 'Join' });
    expect(join).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText(/Table code/), 'abc12');
    expect(join).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText(/Table code/), '3');
    await userEvent.click(join);
    expect(window.location.pathname).toBe('/t/ABC123');
  });

  it('shows the signed-in user and signs out', async () => {
    api.getMe.mockResolvedValue(google);
    api.logout.mockResolvedValue(undefined);
    render(<App />);
    const bar = within(await screen.findByRole('banner'));
    expect(bar.getByRole('link', { name: 'Your account' })).toHaveTextContent('Alice');
    await userEvent.click(bar.getByRole('button', { name: 'Sign out' }));
    expect(api.logout).toHaveBeenCalled();
    expect(bar.queryByRole('link', { name: 'Your account' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Sign in with Google' }).length).toBeGreaterThan(0);
  });

  it('shows a not-found page for an address that does not exist, with a way back', async () => {
    goTo('/nope');
    api.getMe.mockResolvedValue(null);
    render(<App />);
    expect(await screen.findByText('This hand was folded.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Back to p3poker' }));
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByText('Poker night, no setup.')).toBeInTheDocument();
  });

  it('shows the account page at /account: a sign-in prompt to visitors, the profile to a signed-in player', async () => {
    goTo('/account');
    api.getMe.mockResolvedValue(null);
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { name: 'Your account' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Sign in with Google' })[0]).toHaveAttribute(
      'href',
      '/api/auth/google?next=%2Faccount',
    );
    unmount();

    api.getMe.mockResolvedValue(google);
    api.getProfile.mockResolvedValue({
      enabled: true,
      profile: { name: 'Alice', avatarMode: 'generated', hasGooglePhoto: false, hasUpload: false, updatedAt: 1 },
    });
    render(<App />);
    expect(await screen.findByLabelText(/Display name/)).toHaveValue('Alice');
  });

  it('reaches the account page from the top bar without reloading', async () => {
    api.getMe.mockResolvedValue(google);
    api.getProfile.mockResolvedValue({ enabled: false, profile: null });
    render(<App />);
    await userEvent.click(within(await screen.findByRole('banner')).getByRole('link', { name: 'Your account' }));
    expect(window.location.pathname).toBe('/account');
    expect(await screen.findByLabelText(/Display name/)).toBeInTheDocument();
  });

  it('lets you find a table again after leaving it: on the home page and from the top bar', async () => {
    localStorage.setItem(
      'poker.tables',
      JSON.stringify([{ id: 'ABC123', host: true, blinds: { small: 10, big: 20 }, visitedAt: Date.now() }]),
    );
    api.tableExists.mockResolvedValue(true);
    api.getMe.mockResolvedValue(google);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Your tables' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to table' })).toHaveAttribute('href', '/t/ABC123');
    expect(within(screen.getByRole('banner')).getByRole('link', { name: /Your tables/ })).toHaveTextContent('1');
  });

  it('does not offer a table that no longer exists', async () => {
    localStorage.setItem(
      'poker.tables',
      JSON.stringify([{ id: 'GONE11', host: false, blinds: { small: 10, big: 20 }, visitedAt: Date.now() }]),
    );
    api.tableExists.mockResolvedValue(false);
    api.getMe.mockResolvedValue(null);
    render(<App />);
    await screen.findByRole('heading', { name: 'Poker night, no setup.' });
    await waitFor(() => expect(api.tableExists).toHaveBeenCalledWith('GONE11'));
    expect(screen.queryByRole('heading', { name: 'Your tables' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('banner')).queryByRole('link', { name: /Your tables/ })).not.toBeInTheDocument();
  });

  it('has a footer on the home page but not at a table', async () => {
    api.getMe.mockResolvedValue(google);
    const { unmount } = render(<App />);
    expect(await screen.findByRole('contentinfo')).toHaveTextContent(/Play money only/);
    unmount();
    goTo('/t/ABCDEF');
    api.tableExists.mockResolvedValue(true);
    render(<App />);
    await screen.findByRole('banner');
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });

  it('tells you when a table link is dead', async () => {
    goTo('/t/ABCDEF');
    api.getMe.mockResolvedValue(google);
    api.tableExists.mockResolvedValue(false);
    render(<App />);
    expect(await screen.findByText(/Table ABCDEF does not exist/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(window.location.pathname).toBe('/');
  });

  it('asks a visitor without a session for a nickname, then lets them in as a guest', async () => {
    goTo('/t/abcdef');
    api.getMe.mockResolvedValue(null);
    api.tableExists.mockResolvedValue(true);
    api.guestLogin.mockResolvedValue({ id: 'g1', name: 'Zed', kind: 'guest' });
    render(<App />);
    expect(await screen.findByText(/Join table/)).toBeInTheDocument();
    expect(api.tableExists).toHaveBeenCalledWith('ABCDEF'); // codes are upper-cased
    const play = screen.getByRole('button', { name: 'Play as guest' });
    expect(play).toBeDisabled();
    await userEvent.type(screen.getByPlaceholderText('Your nickname'), 'Zed');
    await userEvent.click(play);
    expect(api.guestLogin).toHaveBeenCalledWith('Zed');
    expect(await screen.findByText('Connecting…')).toBeInTheDocument();
    expect(FakeWebSocket.last.url).toContain('/api/tables/ABCDEF/ws');
  });
});
