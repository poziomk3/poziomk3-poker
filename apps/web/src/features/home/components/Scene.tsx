import { type CSSProperties, type ReactNode, useRef } from 'react';
import { cx } from '@/shared/lib';
import { useParallax } from '../hooks/useParallax';
import s from './Scene.module.css';

/** A section whose decorative layers drift as you scroll. Put `Layer`s inside it, behind the content. */
export function Scene({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useParallax(ref);
  return (
    <div ref={ref} className={cx(s.scene, className)}>
      {children}
    </div>
  );
}

interface LayerProps {
  /** Pixels moved per pixel scrolled. Negative moves against the scroll (further away); positive moves with it (nearer). */
  speed: number;
  /** Where the layer sits, as CSS offsets from the scene's edges. */
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

/** One decorative layer. It is hidden from screen readers and never catches the pointer. */
export function Layer({ speed, style, className, children }: LayerProps) {
  return (
    <span aria-hidden="true" className={cx(s.layer, className)} style={{ ...style, '--speed': speed } as CSSProperties}>
      {children}
    </span>
  );
}
