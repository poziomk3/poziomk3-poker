import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ShowCards } from './ShowCards';

const names = () => screen.getAllByRole('button').map((b) => b.textContent);

describe('ShowCards', () => {
  it('says what the buttons are for', () => {
    render(<ShowCards shown={[]} onShow={vi.fn()} />);
    expect(screen.getByText('Show your cards')).toBeVisible();
    expect(screen.getByRole('group', { name: 'Show your cards' })).toBeInTheDocument();
  });

  it('shows the left card, the right card or both', async () => {
    const onShow = vi.fn();
    render(<ShowCards shown={[]} onShow={onShow} />);
    await userEvent.click(screen.getByRole('button', { name: 'Left' }));
    expect(onShow).toHaveBeenLastCalledWith([0]);
    await userEvent.click(screen.getByRole('button', { name: 'Right' }));
    expect(onShow).toHaveBeenLastCalledWith([1]);
    await userEvent.click(screen.getByRole('button', { name: 'Both' }));
    expect(onShow).toHaveBeenLastCalledWith([0, 1]);
  });

  it('keeps every button where it is once a card is shown, only greying that one out', () => {
    const { rerender } = render(<ShowCards shown={[]} onShow={vi.fn()} />);
    const before = names();
    rerender(<ShowCards shown={[0]} onShow={vi.fn()} />);
    expect(names()).toEqual(before);
    expect(screen.getByRole('button', { name: 'Left' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Right' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Both' })).toBeEnabled();
    rerender(<ShowCards shown={[0, 1]} onShow={vi.fn()} />);
    expect(names()).toEqual(before);
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled();
  });
});
