import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SETTINGS, makeSeat, makeView } from '@/test/fixtures';
import { HostPanel } from './HostPanel';

const setup = (view = makeView()) => {
  const send = vi.fn();
  const onClose = vi.fn();
  render(<HostPanel view={view} send={send} onClose={onClose} />);
  return { send, onClose };
};

describe('HostPanel settings', () => {
  it('starts with the table settings and nothing to save', () => {
    setup();
    expect(screen.getByLabelText('Small blind')).toHaveValue(10);
    expect(screen.getByLabelText('Big blind')).toHaveValue(20);
    expect(screen.getByRole('button', { name: 'Save settings' })).toBeDisabled();
  });

  it('sends the changed settings and confirms the save', async () => {
    const { send } = setup();
    const small = screen.getByLabelText('Small blind');
    await userEvent.clear(small);
    await userEvent.type(small, '25');
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(send).toHaveBeenCalledWith({ t: 'settings', settings: { ...SETTINGS, blinds: { small: 25, big: 20 } } });
    expect(screen.getByRole('button', { name: 'Saved ✓' })).toBeInTheDocument();
  });

  it('warns that the hand in progress keeps its blinds', () => {
    setup(makeView({ phase: 'hand' }));
    expect(screen.getByText(/keeps its blinds/)).toBeInTheDocument();
  });

  it('does not warn between hands', () => {
    setup(makeView({ phase: 'between-hands' }));
    expect(screen.queryByText(/keeps its blinds/)).not.toBeInTheDocument();
  });
});

describe('HostPanel players', () => {
  it('cannot remove the host, only other players', () => {
    setup();
    expect(screen.getByText('Host')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(1);
  });

  it('asks for confirmation before removing', async () => {
    const { send } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(send).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(send).toHaveBeenCalledExactlyOnceWith({ t: 'kick', seat: 1 });
  });

  it('shows who is leaving or offline and hides Remove for leavers', () => {
    setup(
      makeView({
        seats: [makeSeat(0), makeSeat(1, { leaving: true }), makeSeat(2, { connected: false }), null, null, null],
      }),
    );
    expect(screen.getByText('leaving after this hand')).toBeInTheDocument();
    expect(screen.getByText('offline')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(1); // only the offline one
  });

  it('closes', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
