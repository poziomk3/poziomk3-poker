/**
 * Emotes: short reactions shown over a player's seat. The server only relays them (nothing about the hand
 * changes), so they are not part of the saved table state.
 */

export interface EmoteDef {
  id: string;
  /** Shown as the tooltip and read out by screen readers. */
  label: string;
  group: 'chat' | 'poker';
  /** Frosts over the sender's seat for as long as it is shown. */
  frost?: boolean;
}

export const EMOTES = [
  // Everyday reactions
  { id: 'thumbs-up', label: 'Nice', group: 'chat' },
  { id: 'clap', label: 'Well played', group: 'chat' },
  { id: 'laugh', label: 'Haha', group: 'chat' },
  { id: 'wow', label: 'Wow', group: 'chat' },
  { id: 'cry', label: 'Ouch', group: 'chat' },
  { id: 'angry', label: 'Grr', group: 'chat' },
  { id: 'think', label: 'Hmm', group: 'chat' },
  { id: 'cool', label: 'Cool', group: 'chat' },
  { id: 'monkey', label: 'I cannot look', group: 'chat' },
  { id: 'cold', label: 'Ice cold', group: 'chat', frost: true },
  // Poker
  { id: 'on-fire', label: 'On fire', group: 'poker' },
  { id: 'money', label: 'Show me the money', group: 'poker' },
  { id: 'bluff', label: 'Bluff?', group: 'poker' },
  { id: 'shark', label: 'Shark', group: 'poker' },
  { id: 'fish', label: 'Fish', group: 'poker' },
  { id: 'luck', label: 'Good luck', group: 'poker' },
  { id: 'dead', label: 'Dead', group: 'poker' },
  { id: 'tank', label: 'Tanking', group: 'poker' },
] as const satisfies readonly EmoteDef[];

export type EmoteId = (typeof EMOTES)[number]['id'];
export type EmoteGroup = EmoteDef['group'];

const IDS: ReadonlySet<string> = new Set(EMOTES.map((e) => e.id));
export const isEmoteId = (value: unknown): value is EmoteId => typeof value === 'string' && IDS.has(value);

/** The least time between two emotes from one player. */
export const EMOTE_GAP_MS = 1500;
/** And at most this many in any window, so a steady stream cannot take over the table. */
export const EMOTE_BURST = { count: 5, windowMs: 20_000 } as const;

export type EmoteVerdict = { ok: true } | { ok: false; waitMs: number };

/**
 * Throttles emotes per player. Kept in memory by whoever relays them (it is fine to lose it when the
 * table's Durable Object restarts: the worst case is one extra burst).
 */
export class EmoteLimiter {
  private readonly sent = new Map<string, number[]>();

  /** Whether `playerId` may send an emote at `now`; records it when allowed. */
  allow(playerId: string, now: number): EmoteVerdict {
    this.forget(now);
    const times = this.sent.get(playerId) ?? [];
    const last = times.at(-1);
    if (last !== undefined && now - last < EMOTE_GAP_MS) return { ok: false, waitMs: EMOTE_GAP_MS - (now - last) };
    if (times.length >= EMOTE_BURST.count) {
      return { ok: false, waitMs: Math.max(0, times[0]! + EMOTE_BURST.windowMs - now) };
    }
    this.sent.set(playerId, [...times, now]);
    return { ok: true };
  }

  /** How many players are being tracked. */
  get size(): number {
    return this.sent.size;
  }

  private forget(now: number): void {
    for (const [id, times] of this.sent) {
      const recent = times.filter((t) => now - t < EMOTE_BURST.windowMs);
      if (recent.length === 0) this.sent.delete(id);
      else if (recent.length !== times.length) this.sent.set(id, recent);
    }
  }
}
