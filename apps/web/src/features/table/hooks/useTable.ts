import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMessage, HandRecordView, ReviewData, ServerMessage, TableView } from '@poker/table';
import { withLocalClock } from '../lib/clock';
import { type ActiveEmote, EMOTE_SHOW_MS } from '../lib/emotes';

export function useTable(id: string, enabled: boolean) {
  const [view, setView] = useState<TableView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [history, setHistory] = useState<HandRecordView[]>([]);
  const [review, setReview] = useState<ReviewData | null>(null);
  const [emotes, setEmotes] = useState<Record<number, ActiveEmote>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const emoteKey = useRef(0);
  const emoteTimers = useRef(new Map<number, number>());

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let retry = 0;
    let timer: number | undefined;
    const connect = () => {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${location.host}/api/tables/${id}/ws`);
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
      };
      ws.onmessage = (e) => {
        const msg = JSON.parse(String(e.data)) as ServerMessage;
        if (msg.t === 'state') setView(withLocalClock(msg.view, msg.now));
        else if (msg.t === 'history') setHistory(msg.hands);
        else if (msg.t === 'review') setReview(msg.data);
        else if (msg.t === 'emote') {
          const key = ++emoteKey.current;
          setEmotes((all) => ({ ...all, [msg.seat]: { id: msg.id, key } }));
          window.clearTimeout(emoteTimers.current.get(msg.seat));
          emoteTimers.current.set(
            msg.seat,
            window.setTimeout(() => {
              setEmotes((all) => {
                // Only remove it if a newer emote has not replaced it in the meantime.
                if (all[msg.seat]?.key !== key) return all;
                const { [msg.seat]: _gone, ...rest } = all;
                return rest;
              });
            }, EMOTE_SHOW_MS),
          );
        } else setError(msg.message);
      };
      ws.onclose = () => {
        setConnected(false);
        if (stopped) return;
        retry++;
        timer = window.setTimeout(connect, Math.min(500 * 2 ** retry, 8000));
      };
    };
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      wsRef.current?.close();
    };
  }, [id, enabled]);

  useEffect(() => {
    if (!error) return;
    const t = window.setTimeout(() => setError(null), 4000);
    return () => window.clearTimeout(t);
  }, [error]);

  const send = useCallback((m: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(m));
  }, []);

  useEffect(() => {
    const timers = emoteTimers.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  return { view, error, connected, send, history, review, emotes };
}

/** Re-renders about twice a second while `active`, for countdowns. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [active]);
  return now;
}
