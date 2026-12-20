import { type ReactNode, useState } from 'react';
import { avatarColor, avatarUrl, cx, identicon } from '@/shared/lib';
import s from './Avatar.module.css';

interface Props {
  name: string;
  /** 'lg' scales with the surrounding font size (it is used on the table); the others are fixed. */
  size?: 'lg' | 'sm' | 'xs';
  /** The player's id. With it the avatar is their picture: Google photo or upload when they have one, else a generated one. */
  playerId?: string;
  /** Changes when the player's picture does, so a browser fetches the new one instead of showing a cached one. */
  version?: number;
  /** A picture to show as it is (for example a preview before saving). */
  src?: string;
  className?: string;
  /** Rings, badges and the like, positioned over the avatar. */
  children?: ReactNode;
}

const SIZE = { lg: s.lg, sm: s.avatarSm, xs: s.dot };

/** What to put in the circle: the picture to load, or null for the coloured disc with an initial. */
function pictureFor({ src, playerId, version }: Pick<Props, 'src' | 'playerId' | 'version'>, failed: string | null) {
  if (src) return src;
  if (!playerId) return null;
  const saved = avatarUrl(playerId, version);
  return saved && saved !== failed ? saved : identicon(playerId);
}

export function Avatar({ name, size = 'sm', playerId, version, src, className, children }: Props) {
  // A Google player without a picture gets a 404 from the server; then the generated one is shown instead.
  const [failed, setFailed] = useState<string | null>(null);
  const picture = pictureFor({ src, playerId, version }, failed);
  return (
    <span className={cx(SIZE[size], className)} style={picture ? undefined : { background: avatarColor(name) }}>
      {picture ? (
        <img className={s.img} src={picture} alt="" onError={() => setFailed(picture)} draggable={false} />
      ) : (
        <span className={size === 'lg' ? s.initial : undefined}>{name.slice(0, 1).toUpperCase()}</span>
      )}
      {children}
    </span>
  );
}
