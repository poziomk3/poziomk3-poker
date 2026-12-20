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
  /** Where the panel opens: under the button, to its left (the default), or above it, centred. */
  placement?: 'down' | 'up';
  /** Extra class for the button, to restyle it where it is used. */
  triggerClassName?: string;
}

/** An icon button that opens a small panel under it; a click outside or Escape closes it. */
export function Popover({ icon, label, children, placement = 'down', triggerClassName }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div className={s.wrap} ref={ref}>
      <IconButton
        icon={icon}
        label={label}
        active={open}
        className={triggerClassName}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      {open && (
        <div className={cx('u-slide-in', s.panel, placement === 'up' && s.up)} role="dialog" aria-label={label}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      )}
    </div>
  );
}
