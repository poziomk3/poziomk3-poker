import type { ReactNode } from 'react';
import { cx } from '@/shared/lib';
import { Button } from '../Button/Button';
import { useText } from '../messages';
import s from './Drawer.module.css';

interface Props {
  title: string;
  onClose: () => void;
  /** Extra buttons next to "Close". */
  actions?: ReactNode;
  /** Which edge it slides in from. */
  side?: 'left' | 'right';
  className?: string;
  children: ReactNode;
}

/** A panel that slides in from the left or right edge of its (relatively positioned) container. */
export function Drawer({ title, onClose, actions, side = 'right', className, children }: Props) {
  const t = useText();
  return (
    <aside className={cx('u-slide-in', s.drawer, side === 'left' && s.left, className)}>
      <header>
        <b>{title}</b>
        <span className={s.actions}>
          {actions}
          <Button variant="link" onClick={onClose}>
            {t('drawer.close')}
          </Button>
        </span>
      </header>
      {children}
    </aside>
  );
}
