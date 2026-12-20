import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionGrid } from './ActionGrid';

const actions = [
  { name: 'Fold', kind: 'fold' },
  { name: 'Push', kind: 'raise' },
] as const;
const mix = (hand: string) => (hand === 'AA' ? [0, 1] : hand === 'KK' ? [0.4, 0.6] : [1, 0]);

describe('ActionGrid', () => {
  it('shows all 169 hands and says what each does, leaving out actions it never takes', () => {
    render(<ActionGrid label="Chart" actions={actions} mix={mix} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole('group', { name: 'Chart' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(169);
    expect(screen.getByRole('button', { name: 'AA: Push 100%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'KK: Fold 40%, Push 60%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '72o: Fold 100%' })).toBeInTheDocument();
  });

  it('colours each square by its mix', () => {
    render(<ActionGrid label="Chart" actions={actions} mix={mix} selected={null} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: /^KK:/ }).style.background).toContain('linear-gradient');
    expect(screen.getByRole('button', { name: /^AA:/ }).style.background).toContain('--a-raise');
  });

  it('marks the selected hand', () => {
    render(<ActionGrid label="Chart" actions={actions} mix={mix} selected="KK" onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: /^KK:/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^AA:/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports a hand when it is clicked, hovered or focused', async () => {
    const onSelect = vi.fn();
    render(<ActionGrid label="Chart" actions={actions} mix={mix} selected={null} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /^AA:/ }));
    expect(onSelect).toHaveBeenLastCalledWith('AA');
    fireEvent.pointerEnter(screen.getByRole('button', { name: /^KK:/ }));
    expect(onSelect).toHaveBeenLastCalledWith('KK');
    screen.getByRole('button', { name: /^AKs:/ }).focus();
    expect(onSelect).toHaveBeenLastCalledWith('AKs');
  });
});
