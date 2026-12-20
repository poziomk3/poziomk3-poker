import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('is named by its label when it only has an icon', () => {
    render(<IconButton icon={Settings} label="Host controls" />);
    expect(screen.getByRole('button', { name: 'Host controls' })).toHaveAttribute('title', 'Host controls');
  });

  it('is named by its visible text when it has some', () => {
    render(<IconButton icon={Settings} label="Longer tooltip" text="Review" />);
    expect(screen.getByRole('button', { name: 'Review' })).toHaveAttribute('title', 'Longer tooltip');
  });

  it('clicks, and can be disabled', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<IconButton icon={Settings} label="Go" onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<IconButton icon={Settings} label="Go" onClick={onClick} disabled />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
