import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from './Drawer';

describe('Drawer', () => {
  it('shows its title and content, and closes', async () => {
    const onClose = vi.fn();
    render(
      <Drawer title="History" onClose={onClose}>
        <p>hand 1</p>
      </Drawer>,
    );
    expect(screen.getByText('History')).toBeInTheDocument();
    expect(screen.getByText('hand 1')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('opens from the right unless told to use the left', () => {
    const { container, rerender } = render(
      <Drawer title="A" onClose={() => {}}>
        x
      </Drawer>,
    );
    expect(container.firstElementChild).not.toHaveClass('left');
    rerender(
      <Drawer title="A" side="left" onClose={() => {}}>
        x
      </Drawer>,
    );
    expect(container.firstElementChild).toHaveClass('left');
  });
});
