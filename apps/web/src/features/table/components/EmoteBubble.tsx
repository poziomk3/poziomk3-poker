import { cx } from '@/shared/lib';
import { type ActiveEmote, LOOKS, variantOf } from '../lib/emotes';
import { useText } from '../messages';
import s from './Emote.module.css';

/** Where each flake falls: horizontal position (% of the avatar), start delay (s) and size (em). */
const FLAKES = [
  { x: 6, delay: 0, size: 1.3 },
  { x: 24, delay: 0.35, size: 1.01 },
  { x: 42, delay: 0.1, size: 1.45 },
  { x: 58, delay: 0.55, size: 1.09 },
  { x: 76, delay: 0.2, size: 1.38 },
  { x: 92, delay: 0.45, size: 1.01 },
  { x: 33, delay: 0.8, size: 1.16 },
  { x: 67, delay: 0.95, size: 1.3 },
];

/** A reaction beside the avatar: it pops in, moves in one of its ways, then fades. */
export function EmoteBubble({ emote, side }: { emote: ActiveEmote; side: 'left' | 'right' }) {
  const t = useText();
  return (
    <div className={cx(s.bubble, s[side])} role="img" aria-label={t(`emote.${emote.id}`)}>
      <span className={cx(s.glyph, s[variantOf(emote.id, emote.key)])}>{LOOKS[emote.id].glyph}</span>
    </div>
  );
}

/** Snowflakes drifting down over the avatar while a seat is frozen. */
export function Snowfall() {
  return (
    <div className={s.snow} aria-hidden="true">
      {FLAKES.map((f, i) => (
        <i
          key={i}
          style={{ left: `${f.x}%`, animationDelay: `${f.delay}s`, fontSize: `${f.size}em` }}
          className={s.flake}
        >
          ❄
        </i>
      ))}
    </div>
  );
}
