import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useReveal } from './useReveal';

function Probe() {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return <div ref={ref}>{shown ? 'shown' : 'hidden'}</div>;
}

afterEach(() => vi.unstubAllGlobals());

describe('useReveal', () => {
  it('shows at once when the browser cannot watch scrolling', () => {
    render(<Probe />);
    expect(screen.getByText('shown')).toBeInTheDocument();
  });

  it('waits until the element scrolls into view, then stays shown and stops watching', () => {
    let notify: (entries: { isIntersecting: boolean }[]) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: typeof notify) {
          notify = cb;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
    render(<Probe />);
    expect(screen.getByText('hidden')).toBeInTheDocument();
    act(() => notify([{ isIntersecting: false }]));
    expect(screen.getByText('hidden')).toBeInTheDocument();
    act(() => notify([{ isIntersecting: true }]));
    expect(screen.getByText('shown')).toBeInTheDocument();
    expect(disconnect).toHaveBeenCalled();
  });
});
