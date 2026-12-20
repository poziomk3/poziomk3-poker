import { useCallback, useEffect, useRef, useState } from 'react';
import { EMOTE_GAP_MS, type EmoteId, EmoteLimiter } from '@poker/table';
import type { Send } from '@/shared/lib';

/**
 * Sends emotes, with the same throttle the server applies, so the buttons can say "wait" instead of the
 * server having to refuse. The server still enforces it.
 */
export function useEmoteSender(send: Send): { sendEmote: (id: EmoteId) => void; cooling: boolean } {
  const limiter = useRef(new EmoteLimiter());
  const [cooling, setCooling] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const sendEmote = useCallback(
    (id: EmoteId) => {
      const now = Date.now();
      const verdict = limiter.current.allow('me', now);
      window.clearTimeout(timer.current);
      setCooling(true);
      timer.current = window.setTimeout(() => setCooling(false), verdict.ok ? EMOTE_GAP_MS : verdict.waitMs);
      if (verdict.ok) send({ t: 'emote', id });
    },
    [send],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { sendEmote, cooling };
}
