import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRef } from 'react';
import { Layer, Scene } from '../components/Scene';
import { useParallax } from './useParallax';

type Rect = { top: number; height: number };
const rectOf = (r: Rect) => () => ({
  ...r,
  bottom: r.top + r.height,
  left: 0,
  right: 0,
  width: 0,
  x: 0,
  y: r.top,
  toJSON() {},
});

/** requestAnimationFrame that runs when we say so, to prove many scroll events become one update. */
let frames: FrameRequestCallback[] = [];
const flush = () => act(() => void frames.splice(0).forEach((f) => f(0)));

beforeEach(() => {
  frames = [];
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q }));
});
afterEach(() => vi.unstubAllGlobals());

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  useParallax(ref);
  return <div ref={ref} data-testid="probe" />;
}

/** A scrolling box (the page's scroller) holding the probe. Tests give both fake positions with `place`. */
function mount() {
  return render(
    <div data-testid="scroller" style={{ overflowY: 'auto' }}>
      <Probe />
    </div>,
  );
}
const place = (box: HTMLElement, r: Rect) => (box.getBoundingClientRect = rectOf(r) as never);

describe('useParallax', () => {
  it('sets --shift to how far the section is from the middle of the scroller, and follows scrolling', () => {
    const { getByTestId } = mount();
    const scroller = getByTestId('scroller');
    const probe = getByTestId('probe');
    place(scroller, { top: 0, height: 800 }); // middle at 400
    place(probe, { top: 700, height: 200 }); // centre at 800
    act(() => void scroller.dispatchEvent(new Event('scroll')));
    flush();
    expect(probe.style.getPropertyValue('--shift')).toBe('400');

    place(probe, { top: 300, height: 200 }); // scrolled 400px: centre at 400
    act(() => void scroller.dispatchEvent(new Event('scroll')));
    flush();
    expect(probe.style.getPropertyValue('--shift')).toBe('0');
  });

  it('does one update per frame however many scroll events arrive', () => {
    const { getByTestId } = mount();
    const scroller = getByTestId('scroller');
    frames.length = 0;
    for (let i = 0; i < 20; i++) scroller.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(1);
  });

  it('measures against the window when nothing around it scrolls', () => {
    const { getByTestId } = render(<Probe />);
    const probe = getByTestId('probe');
    place(probe, { top: 100, height: 100 }); // centre 150, window middle at 384 (jsdom height 768)
    act(() => void window.dispatchEvent(new Event('resize')));
    flush();
    expect(probe.style.getPropertyValue('--shift')).toBe(String(150 - window.innerHeight / 2));
  });

  it('stops listening when it unmounts', () => {
    const { getByTestId, unmount } = mount();
    const scroller = getByTestId('scroller');
    unmount();
    frames.length = 0;
    scroller.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
  });

  it('does nothing for people who ask for less motion', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: true, media: q }));
    const { getByTestId } = mount();
    getByTestId('scroller').dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
    expect(getByTestId('probe').style.getPropertyValue('--shift')).toBe('');
  });
});

describe('Scene and Layer', () => {
  it('hides a layer from screen readers and gives it its speed and position', () => {
    const { container } = render(
      <Scene>
        <Layer speed={-0.2} style={{ left: '7%' }}>
          <b>chip</b>
        </Layer>
      </Scene>,
    );
    const layer = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(layer).toHaveTextContent('chip');
    expect(layer.style.getPropertyValue('--speed')).toBe('-0.2');
    expect(layer.style.left).toBe('7%');
  });
});
