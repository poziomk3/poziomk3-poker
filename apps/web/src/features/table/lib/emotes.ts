import { EMOTES, type EmoteDef, type EmoteGroup, type EmoteId } from '@poker/table';

/** How the picture moves while it is shown. Each is a keyframe in `Emote.module.css`. */
export type EmoteFx =
  | 'bounce'
  | 'shake'
  | 'spin'
  | 'pulse'
  | 'wobble'
  | 'float'
  | 'drop'
  | 'chatter'
  | 'jelly'
  | 'swing'
  | 'zoom'
  | 'flip'
  | 'hop'
  | 'tada'
  | 'ghost'
  | 'headbang'
  | 'squeeze'
  | 'tremble';

export interface EmoteLook {
  glyph: string;
  /** Different ways to move. Each time the emote is sent the next one is used, so it does not look the same twice. */
  fx: readonly [EmoteFx, ...EmoteFx[]];
}

/** What each emote looks like. Typed over every id, so adding an emote to the catalogue fails here until it has one. */
export const LOOKS: Record<EmoteId, EmoteLook> = {
  'thumbs-up': { glyph: '👍', fx: ['bounce', 'tada', 'hop'] },
  clap: { glyph: '👏', fx: ['squeeze', 'pulse', 'jelly'] },
  laugh: { glyph: '😂', fx: ['chatter', 'shake', 'jelly'] },
  wow: { glyph: '😮', fx: ['zoom', 'pulse', 'jelly'] },
  cry: { glyph: '😢', fx: ['float', 'tremble', 'drop'] },
  angry: { glyph: '😡', fx: ['shake', 'pulse', 'headbang'] },
  think: { glyph: '🤔', fx: ['wobble', 'swing', 'flip'] },
  cool: { glyph: '😎', fx: ['bounce', 'flip', 'tada'] },
  monkey: { glyph: '🙈', fx: ['shake', 'hop', 'jelly'] },
  cold: { glyph: '🥶', fx: ['tremble', 'shake', 'jelly'] },
  'on-fire': { glyph: '🔥', fx: ['pulse', 'tada', 'zoom'] },
  money: { glyph: '🤑', fx: ['spin', 'bounce', 'flip'] },
  bluff: { glyph: '🃏', fx: ['flip', 'spin', 'swing'] },
  shark: { glyph: '🦈', fx: ['hop', 'wobble', 'zoom'] },
  fish: { glyph: '🐟', fx: ['hop', 'wobble', 'float'] },
  luck: { glyph: '🍀', fx: ['spin', 'tada', 'float'] },
  // The skull gets the silliest ones: it falls over, rattles with laughter, or floats off like a ghost.
  dead: { glyph: '💀', fx: ['drop', 'chatter', 'ghost'] },
  tank: { glyph: '🐢', fx: ['wobble', 'swing', 'float'] },
};

export const GROUPS: { id: EmoteGroup; title: string }[] = [
  { id: 'chat', title: 'Reactions' },
  { id: 'poker', title: 'Poker' },
];

/** How long an emote stays over a seat. */
export const EMOTE_SHOW_MS = 3200;

export const emotesIn = (group: EmoteGroup) => EMOTES.filter((e) => e.group === group);
export const emoteInfo = (id: EmoteId): EmoteDef => EMOTES.find((e) => e.id === id)!;
/** Whether this emote frosts over the seat that sent it. */
export const frostsSeat = (id: EmoteId): boolean => !!emoteInfo(id).frost;

/** The way this emote moves this time: it steps through its variations as `key` counts up. */
export const variantOf = (id: EmoteId, key: number): EmoteFx => {
  const { fx } = LOOKS[id];
  return fx[Math.abs(key) % fx.length]!;
};

/** An emote currently being shown over a seat. `key` changes with every emote, so the animation restarts. */
export interface ActiveEmote {
  id: EmoteId;
  key: number;
}
