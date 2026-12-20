import { useEffect, useRef } from 'react';
import { sounds } from '@/shared/audio';
import { type ActiveEmote, isIce } from '../lib/emotes';

/** Plays a sound for each emote that appears (each has a new `key`), a different one for the freezing ones. */
export function useEmoteSounds(emotes: Record<number, ActiveEmote>): void {
  const seen = useRef(new Set<number>());
  useEffect(() => {
    for (const emote of Object.values(emotes)) {
      if (seen.current.has(emote.key)) continue;
      seen.current.add(emote.key);
      if (isIce(emote.id)) sounds.freeze();
      else sounds.emote();
    }
  }, [emotes]);
}
