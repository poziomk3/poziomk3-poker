import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Link } from './Link';

afterEach(() => history.pushState(null, '', '/'));

describe('Link', () => {
  it('changes the page without reloading on a plain click', async () => {
    const onPop = vi.fn();
    window.addEventListener('popstate', onPop);
    render(<Link href="/account">Account</Link>);
    await userEvent.click(screen.getByRole('link', { name: 'Account' }));
    expect(location.pathname).toBe('/account');
    expect(onPop).toHaveBeenCalled();
    window.removeEventListener('popstate', onPop);
  });

  it('leaves new-tab clicks to the browser', async () => {
    render(<Link href="/account">Account</Link>);
    const link = screen.getByRole('link', { name: 'Account' });
    for (const mod of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      fireEvent.click(link, mod);
      expect(location.pathname).toBe('/');
    }
  });

  it('does nothing extra for links that open in a new tab', async () => {
    render(
      <Link href="/account" target="_blank">
        Account
      </Link>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Account' }));
    expect(location.pathname).toBe('/');
  });

  it("runs the caller's click handler first and respects it cancelling", async () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(
      <Link href="/account" onClick={onClick}>
        Account
      </Link>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Account' }));
    expect(onClick).toHaveBeenCalled();
    expect(location.pathname).toBe('/');
  });
});
