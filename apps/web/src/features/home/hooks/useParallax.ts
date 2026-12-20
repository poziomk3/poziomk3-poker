import { type RefObject, useEffect } from 'react';
import { centreOffset, clampShift } from '../lib/parallax';

/** The nearest ancestor that scrolls, or null when the page itself does. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
  }
  return null;
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Keeps the CSS variable `--shift` on the element equal to how far its centre is from the middle of the scrolling
 * area (in pixels). Layers inside it move by `--shift * their own speed`, so far layers drift slowly and near ones fast.
 * Does nothing for people who ask for less motion.
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const scroller = scrollerOf(el);
    const target: HTMLElement | Window = scroller ?? window;
    let frame = 0;

    const update = () => {
      frame = 0;
      const view = scroller ? scroller.getBoundingClientRect() : { top: 0, height: window.innerHeight };
      el.style.setProperty('--shift', String(clampShift(centreOffset(el.getBoundingClientRect(), view))));
    };
    // One update per animation frame, however many scroll events arrive.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    target.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      target.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}
