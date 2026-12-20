import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, LinkButton } from './Button';

describe('Button', () => {
  it('clicks', async () => {
    const onClick = vi.fn();
    render(
      <Button variant="gold" onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not click while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button variant="call" disabled onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('passes through native attributes', () => {
    render(
      <Button variant="icon" title="Mute">
        x
      </Button>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Mute');
  });
});

describe('LinkButton', () => {
  it('is a real link', () => {
    render(
      <LinkButton variant="gold" href="/api/auth/google">
        Sign in
      </LinkButton>,
    );
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/api/auth/google');
  });
});
