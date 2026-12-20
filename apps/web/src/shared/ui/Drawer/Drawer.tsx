import type { ReactNode } from 'react';
import { cx } from '@/shared/lib';
import { Button } from '../Button/Button';
import s from './Drawer.module.css';

interface Props {
  title: string;
  onClose: () => void;
  /** Extra buttons next to "Close". */
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** A panel that slides in from the right edge of its (relatively positioned) container. */
export function Drawer({ title, onClose, actions, className, children }: Props) {
  return (
    <aside className={cx('u-slide-in', s.drawer, className)}>
      <header>
        <b>{title}</b>
        <span className={s.actions}>
          {actions}
          <Button variant="link" onClick={onClose}>
            Close
          </Button>
        </span>
      </header>
      {children}
    </aside>
  );
}
