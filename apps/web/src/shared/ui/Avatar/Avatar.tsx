import type { ReactNode } from 'react';
import { avatarColor, cx } from '@/shared/lib';
import s from './Avatar.module.css';

interface Props {
  name: string;
  /** 'lg' scales with the surrounding font size (it is used on the table); the others are fixed. */
  size?: 'lg' | 'sm' | 'xs';
  /** A picture chosen by the player. Without one the avatar is a coloured disc with their initial. */
  src?: string;
  className?: string;
  /** Rings, badges and the like, positioned over the avatar. */
  children?: ReactNode;
}

const SIZE = { lg: s.lg, sm: s.avatarSm, xs: s.dot };

export function Avatar({ name, size = 'sm', src, className, children }: Props) {
  return (
    <span className={cx(SIZE[size], className)} style={src ? undefined : { background: avatarColor(name) }}>
      {src ? (
        <img className={s.img} src={src} alt="" />
      ) : (
        <span className={size === 'lg' ? s.initial : undefined}>{name.slice(0, 1).toUpperCase()}</span>
      )}
      {children}
    </span>
  );
}
