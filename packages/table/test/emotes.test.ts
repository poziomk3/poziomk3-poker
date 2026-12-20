import { describe, expect, it } from 'vitest';
import { EMOTES, EMOTE_BURST, EMOTE_GAP_MS, EmoteLimiter, isEmoteId } from '../src/emotes';

describe('emote catalogue', () => {
  it('has unique ids and the three groups', () => {
    const ids = EMOTES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(EMOTES.map((e) => e.group))).toEqual(new Set(['chat', 'poker']));
  });

  it('recognises only known ids', () => {
    expect(isEmoteId(EMOTES[0]!.id)).toBe(true);
    expect(isEmoteId('nope')).toBe(false);
    expect(isEmoteId(5)).toBe(false);
    expect(isEmoteId('__proto__')).toBe(false);
  });
});

describe('the frozen face', () => {
  it('is the only emote that frosts the seat, and the snowflake, ice cube and snowman are gone', () => {
    const frosty = (EMOTES as readonly { id: string; frost?: boolean }[]).filter((e) => e.frost).map((e) => e.id);
    expect(frosty).toEqual(['cold']);
    for (const gone of ['freeze', 'ice-cube', 'snowman']) expect(isEmoteId(gone)).toBe(false);
  });

  it('has the monkey', () => {
    expect(isEmoteId('monkey')).toBe(true);
  });
});

describe('EmoteLimiter', () => {
  it('lets the first emote through', () => {
    expect(new EmoteLimiter().allow('a', 0)).toEqual({ ok: true });
  });

  it('makes the same player wait between emotes, and says how long', () => {
    const l = new EmoteLimiter();
    l.allow('a', 1000);
    expect(l.allow('a', 1000 + EMOTE_GAP_MS - 300)).toEqual({ ok: false, waitMs: 300 });
    expect(l.allow('a', 1000 + EMOTE_GAP_MS)).toEqual({ ok: true });
  });

  it('does not count a refused emote against the player', () => {
    const l = new EmoteLimiter();
    l.allow('a', 0);
    for (let t = 100; t < EMOTE_GAP_MS; t += 100) l.allow('a', t);
    expect(l.allow('a', EMOTE_GAP_MS)).toEqual({ ok: true });
  });

  it('keeps players apart', () => {
    const l = new EmoteLimiter();
    l.allow('a', 0);
    expect(l.allow('b', 10)).toEqual({ ok: true });
  });

  it('caps a burst even when each emote respects the gap', () => {
    const l = new EmoteLimiter();
    let t = 0;
    for (let i = 0; i < EMOTE_BURST.count; i++) {
      expect(l.allow('a', t).ok).toBe(true);
      t += EMOTE_GAP_MS;
    }
    const refused = l.allow('a', t);
    expect(refused.ok).toBe(false);
    // Free again once the oldest has left the window.
    expect(l.allow('a', EMOTE_BURST.windowMs + 1).ok).toBe(true);
  });

  it('forgets players who have gone quiet', () => {
    const l = new EmoteLimiter();
    l.allow('a', 0);
    l.allow('b', EMOTE_BURST.windowMs * 2);
    expect(l.size).toBe(1);
  });
});
