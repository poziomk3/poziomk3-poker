import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EMOTES } from '@poker/table';
import { EmotePicker } from './EmotePicker';

describe('EmotePicker', () => {
  it('offers every emote under its group, each with a name', () => {
    render(<EmotePicker onPick={vi.fn()} cooling={false} />);
    for (const title of ['Reactions', 'Poker', 'Freezing']) expect(screen.getByText(title)).toBeInTheDocument();
    for (const e of EMOTES) expect(screen.getByRole('button', { name: e.label })).toBeEnabled();
  });

  it('sends the one you pick', async () => {
    const onPick = vi.fn();
    render(<EmotePicker onPick={onPick} cooling={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Freeze!' }));
    expect(onPick).toHaveBeenCalledExactlyOnceWith('freeze');
  });

  it('waits while cooling down, and says so', async () => {
    const onPick = vi.fn();
    render(<EmotePicker onPick={onPick} cooling />);
    expect(screen.getByText(/wait a moment/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nice' }));
    expect(onPick).not.toHaveBeenCalled();
  });
});
