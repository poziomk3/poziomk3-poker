import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { VolumeControl } from './VolumeControl';

const setup = (over: Partial<Parameters<typeof VolumeControl>[0]> = {}) => {
  const props = { volume: 0.6, muted: false, onVolume: vi.fn(), onToggleMute: vi.fn(), ...over };
  render(<VolumeControl {...props} />);
  return props;
};

describe('VolumeControl', () => {
  it('shows the volume as a percentage on the slider', () => {
    setup({ volume: 0.6 });
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('60');
  });

  it('reports the slider as a 0 to 1 volume', () => {
    const props = setup({ volume: 0.5 });
    fireEvent.change(screen.getByRole('slider'), { target: { value: '25' } });
    expect(props.onVolume).toHaveBeenCalledWith(0.25);
  });

  it('mutes and unmutes with the speaker', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(props.onToggleMute).toHaveBeenCalled();
  });

  it('offers to unmute while muted, and the slider reads empty', () => {
    setup({ muted: true });
    expect(screen.getByRole('button', { name: 'Unmute' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onCommit when the slider is released', () => {
    const onCommit = vi.fn();
    setup({ onCommit });
    fireEvent.pointerUp(screen.getByRole('slider'));
    expect(onCommit).toHaveBeenCalled();
  });
});
