import { useEffect, useRef, useState } from 'react';
import type { ReviewData, TableView } from '@poker/table';
import { type HandReview, reviewHand } from '@poker/review';
import type { Send } from '@/shared/lib';

/**
 * Asks the server for this player's review data once their hand is over, then computes the review
 * here in the browser (the Worker's free CPU budget is tiny, and the data is already filtered
 * server-side to what this player may know).
 */
export function useReview(
  view: TableView | null,
  connected: boolean,
  send: Send,
  data: ReviewData | null,
  enabled: boolean,
) {
  const [result, setResult] = useState<{ number: number; review: HandReview } | null>(null);
  const [open, setOpen] = useState(false);
  const requested = useRef<number | null>(null);

  const handNumber = view?.handNumber ?? 0;
  const ready = !!view?.reviewReady;

  useEffect(() => {
    if (!enabled || !connected || !ready) return;
    if (requested.current === handNumber) return;
    requested.current = handNumber;
    send({ t: 'review' });
  }, [enabled, connected, ready, handNumber, send]);

  useEffect(() => {
    if (!enabled || !data || result?.number === data.number) return;
    const t = window.setTimeout(() => {
      try {
        const review = reviewHand(
          { events: data.events, heroSeat: data.heroSeat, names: data.names },
          { seed: data.number },
        );
        setResult({ number: data.number, review });
        setOpen(true);
      } catch {
        /* an incomplete log (e.g. joined mid-hand) just has no review */
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [data, enabled, result?.number]);

  useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);

  // A new hand needs the action buttons: tuck the old review away (the header link reopens it).
  useEffect(() => {
    setOpen(false);
  }, [handNumber]);

  return { result, open, setOpen, pending: enabled && ready && (!result || result.number !== handNumber) };
}
