import { useEffect, useRef } from 'react';
import { type ActiveEmote } from '../lib/emotes';
import { playEmoteSound } from '../lib/emoteSounds';

/** Plays each emote's own sound once, when it appears (each one has a new `key`). */
export function useEmoteSounds(emotes: Record<number, ActiveEmote>): void {
  const seen = useRef(new Set<number>());
  useEffect(() => {
    for (const emote of Object.values(emotes)) {
      if (seen.current.has(emote.key)) continue;
      seen.current.add(emote.key);
      playEmoteSound(emote.id);
    }
  }, [emotes]);
}
