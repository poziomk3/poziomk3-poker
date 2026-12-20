import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeWebSocket } from '@/test/fakeWebSocket';
import { App } from './App';

const api = vi.hoisted(() => ({
  getMe: vi.fn(),
  logout: vi.fn(),
  guestLogin: vi.fn(),
  createTable: vi.fn(),
  tableExists: vi.fn(),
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
    expect(screen.getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?next=%2F',
    );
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
    expect(await screen.findByText(/Alice/)).toBeInTheDocument();
    expect(screen.getByText('(Google)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(api.logout).toHaveBeenCalled();
    expect(screen.queryByText('(Google)')).not.toBeInTheDocument();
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
