import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FrequencyGrid } from './FrequencyGrid';

const frequency = (hand: string) => (hand === 'AA' ? 1 : hand === 'KK' ? 0.5 : 0);

describe('FrequencyGrid', () => {
  it('shows all 169 hands with how often each is played', () => {
    render(<FrequencyGrid label="Shove" frequency={frequency} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole('group', { name: 'Shove' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(169);
    expect(screen.getByRole('button', { name: 'AA, 100%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'KK, 50%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '72o, 0%' })).toBeInTheDocument();
  });

  it('fills each hand from the bottom by its share', () => {
    render(<FrequencyGrid label="Shove" frequency={frequency} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'KK, 50%' }).style.getPropertyValue('--fill')).toBe('50%');
  });

  it('marks the selected hand', () => {
    render(<FrequencyGrid label="Shove" frequency={frequency} selected="KK" onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'KK, 50%' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'AA, 100%' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports a hand when it is clicked, hovered or focused', async () => {
    const onSelect = vi.fn();
    render(<FrequencyGrid label="Shove" frequency={frequency} selected={null} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'AA, 100%' }));
    expect(onSelect).toHaveBeenLastCalledWith('AA');
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'KK, 50%' }));
    expect(onSelect).toHaveBeenLastCalledWith('KK');
    screen.getByRole('button', { name: 'AKs, 0%' }).focus();
    expect(onSelect).toHaveBeenLastCalledWith('AKs');
  });
});
