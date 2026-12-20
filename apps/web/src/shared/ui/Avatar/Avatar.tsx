import { avatarColor } from '@/shared/lib';
import s from './Avatar.module.css';

/** A coloured disc with the player's initial. */
export function Avatar({ name, size = 'sm' }: { name: string; size?: 'sm' | 'xs' }) {
  return (
    <span className={size === 'sm' ? s.avatarSm : s.dot} style={{ background: avatarColor(name) }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
