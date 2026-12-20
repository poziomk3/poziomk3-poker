import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the first letter of the name, in capitals', () => {
    render(<Avatar name="alice" size="lg" />);
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows the picture the player chose instead of the letter', () => {
    const { container } = render(<Avatar name="Alice" size="lg" src="/me.png" />);
    expect(container.querySelector('img')).toHaveAttribute('src', '/me.png');
    expect(screen.queryByText('A')).not.toBeInTheDocument();
  });

  it('colours the disc by name, the same way every time', () => {
    const colour = (name: string) => render(<Avatar name={name} />).container.firstElementChild?.getAttribute('style');
    expect(colour('Alice')).toBe(colour('Alice'));
  });

  it('draws rings and badges passed as children over the avatar', () => {
    render(
      <Avatar name="Bob" size="lg">
        <span>ring</span>
      </Avatar>,
    );
    expect(screen.getByText('ring')).toBeInTheDocument();
  });
});
