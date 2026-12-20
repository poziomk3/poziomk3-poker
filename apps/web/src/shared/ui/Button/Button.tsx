import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { cx } from '@/shared/lib';
import { Link } from '@/shared/router';
import s from './Button.module.css';

export type ButtonVariant = 'fold' | 'check' | 'call' | 'raise' | 'gold' | 'pre' | 'link' | 'icon';
const SOLID: ButtonVariant[] = ['fold', 'check', 'call', 'raise', 'gold', 'pre'];

interface Look {
  variant: ButtonVariant;
  small?: boolean;
  /** Toggled-on state (pre-action buttons). */
  on?: boolean;
  danger?: boolean;
}

const look = ({ variant, small, on, danger }: Look) =>
  cx(SOLID.includes(variant) && s.btn, s[variant], small && s.small, on && s.on, danger && s.danger);

export function Button({
  variant,
  small,
  on,
  danger,
  className,
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={cx(look({ variant, small, on, danger }), className)} {...rest} />;
}

/** A link that looks like a button. Addresses inside the app change the page without a reload. */
export function LinkButton({
  variant,
  small,
  className,
  ...rest
}: Omit<Look, 'on' | 'danger'> & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <Link className={cx(look({ variant, small }), className)} {...rest} />;
}
