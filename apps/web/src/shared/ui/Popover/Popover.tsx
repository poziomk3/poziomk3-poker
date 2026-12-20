import { type ReactNode, useCallback, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/shared/lib';
import { IconButton } from '../IconButton/IconButton';
import s from './Popover.module.css';
import { useDismiss } from './useDismiss';

interface Props {
  icon: LucideIcon;
  label: string;
  /** The content, or a function of `close` for content that closes the panel itself (after a choice). */
  children: ReactNode | ((close: () => void) => ReactNode);
}

/** An icon button that opens a small panel under it; a click outside or Escape closes it. */
export function Popover({ icon, label, children }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div className={s.wrap} ref={ref}>
      <IconButton icon={icon} label={label} active={open} aria-expanded={open} onClick={() => setOpen((v) => !v)} />
      {open && (
        <div className={cx('u-slide-in', s.panel)} role="dialog" aria-label={label}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}
