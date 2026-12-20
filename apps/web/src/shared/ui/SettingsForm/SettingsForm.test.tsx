import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_FORM } from './form';
import { SettingsForm } from './SettingsForm';

describe('SettingsForm', () => {
  it('reports number fields as numbers', async () => {
    const onChange = vi.fn();
    render(<SettingsForm value={{ ...DEFAULT_FORM, maxSeats: 1 }} onChange={onChange} onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Seats'), '8');
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FORM, maxSeats: 18 });
  });

  it('switches the refill mode', async () => {
    const onChange = vi.fn();
    render(<SettingsForm value={DEFAULT_FORM} onChange={onChange} onSubmit={vi.fn()} />);
    await userEvent.selectOptions(screen.getByLabelText('Refills'), 'unlimited');
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_FORM, rebuyMode: 'unlimited' });
  });

  it('only asks for a refill limit when refills are limited', () => {
    const { rerender } = render(<SettingsForm value={DEFAULT_FORM} onChange={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.getByLabelText('Max refills per player')).toBeInTheDocument();
    rerender(<SettingsForm value={{ ...DEFAULT_FORM, rebuyMode: 'off' }} onChange={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.queryByLabelText('Max refills per player')).not.toBeInTheDocument();
  });

  it('renders its children and submits', async () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(
      <SettingsForm value={DEFAULT_FORM} onChange={vi.fn()} onSubmit={onSubmit}>
        <button>Go</button>
      </SettingsForm>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
