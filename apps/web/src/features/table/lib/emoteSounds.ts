import type { EmoteId } from '@poker/table';
import { synth } from '@/shared/audio';

const tone = (freq: number, at: number, dur: number, opts?: Parameters<typeof synth.tone>[3]) =>
  synth.tone(freq, at, dur, opts);
const noise = synth.noise;

/** One short, silly sound for every emote. All are synthesized, so there is nothing to host. */
export const EMOTE_SOUNDS: Record<EmoteId, () => void> = {
  'thumbs-up': () => {
    tone(660, 0, 0.09, { type: 'triangle', vol: 0.1 });
    tone(880, 0.09, 0.16, { type: 'triangle', vol: 0.1 });
  },
  clap: () => [0, 0.12, 0.24, 0.36].forEach((t) => noise(t, 0.06, 2600, 0.2, 0.7)),
  laugh: () =>
    [0, 1, 2, 3, 4].forEach((i) => tone(520 + (i % 2) * 140, i * 0.1, 0.08, { type: 'square', vol: 0.045, to: 420 })),
  wow: () => tone(300, 0, 0.4, { vol: 0.09, to: 950 }),
  cry: () => {
    tone(520, 0, 0.45, { type: 'triangle', vol: 0.09, to: 330 });
    tone(430, 0.45, 0.55, { type: 'triangle', vol: 0.09, to: 240 });
  },
  angry: () => {
    tone(110, 0, 0.4, { type: 'sawtooth', vol: 0.07, to: 75 });
    tone(116, 0, 0.4, { type: 'sawtooth', vol: 0.07, to: 78 });
  },
  think: () => {
    tone(392, 0, 0.2, { type: 'triangle', vol: 0.09 });
    tone(370, 0.25, 0.35, { type: 'triangle', vol: 0.09, to: 349 });
  },
  cool: () => {
    tone(220, 0, 0.14, { type: 'sawtooth', vol: 0.06, to: 440 });
    tone(1760, 0.16, 0.3, { vol: 0.06 });
  },
  monkey: () => {
    tone(720, 0, 0.13, { type: 'triangle', vol: 0.1, to: 520 });
    tone(720, 0.2, 0.13, { type: 'triangle', vol: 0.1, to: 520 });
    tone(480, 0.45, 0.3, { type: 'triangle', vol: 0.1, to: 820 });
  },
  cold: () => {
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) =>
      tone(1800 + (i % 2) * 220, i * 0.05, 0.07, { type: 'triangle', vol: 0.045 }),
    );
    tone(2637, 0.45, 0.6, { vol: 0.045 });
  },
  'on-fire': () => {
    noise(0, 0.7, 1300, 0.12, 0.5);
    tone(140, 0, 0.6, { type: 'sawtooth', vol: 0.045, to: 320 });
  },
  money: () => {
    noise(0, 0.05, 6500, 0.1, 3);
    tone(1568, 0, 0.1, { type: 'triangle', vol: 0.1 });
    tone(2093, 0.1, 0.5, { vol: 0.09 });
  },
  bluff: () => {
    noise(0, 0.07, 4200, 0.13, 1);
    tone(300, 0.12, 0.14, { type: 'triangle', vol: 0.06, to: 250 });
    tone(330, 0.28, 0.14, { type: 'triangle', vol: 0.06, to: 270 });
  },
  // The two low notes that mean something is coming.
  shark: () => [0, 0.55, 0.95, 1.25, 1.5].forEach((t, i) => tone(i % 2 ? 87 : 82, t, 0.4, { vol: 0.16 })),
  fish: () => {
    tone(400, 0, 0.1, { vol: 0.09, to: 800 });
    tone(500, 0.15, 0.1, { vol: 0.09, to: 900 });
    tone(350, 0.32, 0.12, { vol: 0.09, to: 700 });
  },
  luck: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.06, 0.25, { vol: 0.05 })),
  // A sad trombone: womp womp womp woooomp.
  dead: () => {
    noise(0, 0.06, 500, 0.2, 0.6);
    tone(233, 0.05, 0.3, { type: 'sawtooth', vol: 0.08, to: 225 });
    tone(220, 0.4, 0.3, { type: 'sawtooth', vol: 0.08, to: 212 });
    tone(207, 0.75, 0.3, { type: 'sawtooth', vol: 0.08, to: 198 });
    tone(196, 1.1, 0.9, { type: 'sawtooth', vol: 0.08, to: 140 });
  },
  tank: () => [0, 0.5, 1, 1.5, 2].forEach((t, i) => tone(i % 2 ? 760 : 940, t, 0.04, { type: 'square', vol: 0.04 })),
};

export const playEmoteSound = (id: EmoteId): void => EMOTE_SOUNDS[id]();
