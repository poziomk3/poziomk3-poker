import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReviewData, TableView } from '@poker/table';
import { type HandReview, reviewHand } from '@poker/review';
import type { Send } from '@/shared/lib';

/** How long the review popup stays before it goes away on its own. */
export const TOAST_MS = 20_000;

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
  const [open, setOpenState] = useState(false);
  const [toast, setToast] = useState(false);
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
        setToast(true); // a small popup with the grade; the full panel opens only on request
      } catch {
        /* an incomplete log (e.g. joined mid-hand) just has no review */
      }
    }, 30);
    return () => window.clearTimeout(t);
  }, [data, enabled, result?.number]);

  // Opening the panel takes the popup's place.
  const setOpen = useCallback((value: boolean) => {
    setOpenState(value);
    if (value) setToast(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setOpenState(false);
      setToast(false);
    }
  }, [enabled]);

  // A new hand needs the action buttons: tuck the side panel away (the header button reopens it).
  useEffect(() => {
    setOpenState(false);
  }, [handNumber]);

  // The popup goes by itself after a while; it does not get in the way, so it may stay into the next hand.
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(false), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast, result?.number]);

  return {
    result,
    open,
    setOpen,
    toast,
    dismissToast: () => setToast(false),
    pending: enabled && ready && (!result || result.number !== handNumber),
  };
}
