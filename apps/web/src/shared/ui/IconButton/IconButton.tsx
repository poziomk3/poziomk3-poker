import type { ButtonHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/shared/lib';
import s from './IconButton.module.css';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon;
  /** What the button does. It is the tooltip and, when there is no visible text, the accessible name. */
  label: string;
  /** Visible text next to the icon, for the buttons that deserve a word. */
  text?: string;
  /** Pressed or open. */
  active?: boolean;
  /** Leaves or destroys something: turns red on hover. */
  danger?: boolean;
  /** Dimmed, e.g. a feature that is switched off. */
  muted?: boolean;
}

/** A compact button with an icon (from lucide), used for the table's toolbar. */
export function IconButton({ icon: Icon, label, text, active, danger, muted, className, ...rest }: Props) {
  return (
    <button
      type="button"
      className={cx(s.btn, text && s.withText, active && s.active, danger && s.danger, muted && s.muted, className)}
      title={label}
      aria-label={text ? undefined : label}
      {...rest}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      {text && <span>{text}</span>}
    </button>
  );
}
