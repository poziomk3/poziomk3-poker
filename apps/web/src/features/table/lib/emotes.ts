import { EMOTES, type EmoteGroup, type EmoteId } from '@poker/table';

/** How the glyph moves while it is shown. Each is a keyframe in `Emote.module.css`. */
export type EmoteFx = 'bounce' | 'shake' | 'spin' | 'pulse' | 'wobble' | 'float';

export interface EmoteLook {
  glyph: string;
  fx: EmoteFx;
}

/** What each emote looks like. Typed over every id, so adding an emote to the catalogue fails here until it has one. */
export const LOOKS: Record<EmoteId, EmoteLook> = {
  'thumbs-up': { glyph: '👍', fx: 'bounce' },
  clap: { glyph: '👏', fx: 'pulse' },
  laugh: { glyph: '😂', fx: 'shake' },
  wow: { glyph: '😮', fx: 'pulse' },
  cry: { glyph: '😢', fx: 'float' },
  angry: { glyph: '😡', fx: 'shake' },
  think: { glyph: '🤔', fx: 'wobble' },
  cool: { glyph: '😎', fx: 'bounce' },
  'on-fire': { glyph: '🔥', fx: 'pulse' },
  money: { glyph: '🤑', fx: 'bounce' },
  bluff: { glyph: '🃏', fx: 'spin' },
  shark: { glyph: '🦈', fx: 'wobble' },
  fish: { glyph: '🐟', fx: 'wobble' },
  luck: { glyph: '🍀', fx: 'spin' },
  dead: { glyph: '💀', fx: 'shake' },
  tank: { glyph: '🐢', fx: 'wobble' },
  freeze: { glyph: '❄️', fx: 'spin' },
  cold: { glyph: '🥶', fx: 'shake' },
  'ice-cube': { glyph: '🧊', fx: 'bounce' },
  snowman: { glyph: '⛄', fx: 'wobble' },
};

export const GROUPS: { id: EmoteGroup; title: string }[] = [
  { id: 'chat', title: 'Reactions' },
  { id: 'poker', title: 'Poker' },
  { id: 'ice', title: 'Freezing' },
];

/** How long an emote stays over a seat. */
export const EMOTE_SHOW_MS = 3200;

export const emotesIn = (group: EmoteGroup) => EMOTES.filter((e) => e.group === group);
export const emoteInfo = (id: EmoteId) => EMOTES.find((e) => e.id === id)!;
export const isIce = (id: EmoteId): boolean => emoteInfo(id).group === 'ice';

/** An emote currently being shown over a seat. `key` changes with every emote, so the animation restarts. */
export interface ActiveEmote {
  id: EmoteId;
  key: number;
}
