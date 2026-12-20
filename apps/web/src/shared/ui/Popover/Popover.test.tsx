import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Info } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { Popover } from './Popover';

const setup = () =>
  render(
    <div>
      <button>elsewhere</button>
      <Popover icon={Info} label="Table info">
        <p>the rules</p>
      </Popover>
    </div>,
  );

describe('Popover', () => {
  it('is closed until you press its button, and the button says whether it is open', async () => {
    setup();
    const button = screen.getByRole('button', { name: 'Table info' });
    expect(screen.queryByText('the rules')).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(screen.getByText('the rules')).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when you press the button again', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    expect(screen.queryByText('the rules')).not.toBeInTheDocument();
  });

  it('closes on Escape and on a click outside, but not on a click inside', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    await userEvent.click(screen.getByText('the rules'));
    expect(screen.getByText('the rules')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('the rules')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Table info' }));
    await userEvent.click(screen.getByRole('button', { name: 'elsewhere' }));
    expect(screen.queryByText('the rules')).not.toBeInTheDocument();
  });

  it('lets its content close it, for choices that are done once picked', async () => {
    render(
      <Popover icon={Info} label="Pick">
        {(close) => <button onClick={close}>choose</button>}
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pick' }));
    await userEvent.click(screen.getByRole('button', { name: 'choose' }));
    expect(screen.queryByRole('button', { name: 'choose' })).not.toBeInTheDocument();
  });
});
