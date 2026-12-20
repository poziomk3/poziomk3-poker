import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeSeat, makeView } from '@/test/fixtures';
import { Lobby } from './Lobby';

const lobby = (seats = [makeSeat(0), makeSeat(1)], over = {}) =>
  makeView({ phase: 'lobby', seats: [...seats, ...Array(6 - seats.length).fill(null)], ...over });

describe('Lobby', () => {
  it('lets the host start once two players are seated', async () => {
    const send = vi.fn();
    render(<Lobby view={lobby()} userName="Alice" isHost send={send} link="http://x/t/ABCDEF" />);
    await userEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(send).toHaveBeenCalledWith({ t: 'start' });
  });

  it('keeps Start disabled for a single player', () => {
    render(<Lobby view={lobby([makeSeat(0)])} userName="Alice" isHost send={vi.fn()} link="l" />);
    expect(screen.getByRole('button', { name: 'Waiting for a second player…' })).toBeDisabled();
  });

  it('tells other players to wait for the host', () => {
    render(<Lobby view={lobby()} userName="Bob" isHost={false} send={vi.fn()} link="l" />);
    expect(screen.getByText('Waiting for the host to start the game.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start/ })).not.toBeInTheDocument();
  });

  it('lets a spectator take a seat under their own name', async () => {
    const send = vi.fn();
    render(<Lobby view={lobby([makeSeat(0)], { you: null })} userName="Zed" isHost={false} send={send} link="l" />);
    await userEvent.click(screen.getByRole('button', { name: 'Take a seat' }));
    expect(send).toHaveBeenCalledWith({ t: 'join', name: 'Zed' });
  });

  it('marks the host, shows offline players and the invite link', () => {
    const view = lobby([makeSeat(0), makeSeat(1, { connected: false })]);
    render(<Lobby view={view} userName="Alice" isHost send={vi.fn()} link="http://x/t/ABCDEF" />);
    expect(screen.getByText('host')).toBeInTheDocument();
    expect(screen.getByText(/offline/)).toBeInTheDocument();
    expect(screen.getByDisplayValue('http://x/t/ABCDEF')).toHaveAttribute('readonly');
  });
});
