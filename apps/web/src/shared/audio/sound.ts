/** Synthesized sound cues (Web Audio), so there are no audio assets to host or license. */

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
/** Cues are written quietly so they never startle; the master gain lifts them to a comfortable level. */
const BOOST = 1.8;
let master: GainNode | null = null;
let muted = localStorage.getItem('muted') === '1';

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1);
const stored = localStorage.getItem('poker.volume');
let volume = stored === null ? 1 : clamp01(Number(stored));

export const isMuted = () => muted;
export function setMuted(m: boolean): void {
  muted = m;
  localStorage.setItem('muted', m ? '1' : '0');
}

/** Master volume from 0 to 1 (the slider position). It is remembered between visits. */
export const getVolume = () => volume;
export function setVolume(v: number): void {
  volume = clamp01(v);
  localStorage.setItem('poker.volume', String(volume));
  // Loudness is perceived roughly logarithmically, so square the slider position.
  if (master) master.gain.value = volume * volume * BOOST;
}

/**
 * Every cue goes through one gain node, so the volume applies to all of them at once. A limiter after it lets the cues
 * be loud enough to hear clearly without clipping when several overlap.
 */
function output(c: AudioContext): AudioNode {
  if (!master) {
    master = c.createGain();
    master.gain.value = volume * volume * BOOST;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    master.connect(limiter).connect(c.destination);
  }
  return master;
}

function audio(): AudioContext | null {
  if (!ctx) {
    const C =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Browsers block audio until a user gesture; call this from a click handler. */
export const unlockAudio = () => void audio();

/**
 * Keeps trying to start the audio engine on every click, tap or key press until it is really running, then stops.
 * A single "first click" listener is not enough: after a reload the first click may come before the table is open,
 * or the browser may suspend the engine again, and then every cue would be silent.
 */
export function armAudioUnlock(): () => void {
  const events = ['pointerdown', 'keydown', 'touchend'] as const;
  const remove = () => events.forEach((e) => window.removeEventListener(e, unlock));
  function unlock() {
    const c = audio();
    if (!c) return remove();
    void c.resume().then(() => {
      if (c.state === 'running') remove();
    });
  }
  events.forEach((e) => window.addEventListener(e, unlock));
  return remove;
}

export interface ToneOpts {
  type?: OscillatorType;
  vol?: number;
  to?: number;
}

function tone(freq: number, at: number, dur: number, { type = 'sine', vol = 0.15, to }: ToneOpts = {}): void {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(output(c));
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(at: number, dur: number, freq: number, vol = 0.25, q = 1.2): void {
  const c = audio();
  if (!c) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(output(c));
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const guard = (fn: () => void) => () => {
  if (!muted) fn();
};

export const sounds = {
  /** Card slid across felt. */
  deal: guard(() => noise(0, 0.08, 2600, 0.11, 0.9)),
  /** Board card turned over. */
  flip: guard(() => (noise(0, 0.11, 1900, 0.1, 0.8), tone(440, 0.02, 0.07, { vol: 0.02 }))),
  /** Chips clacking. */
  chips: guard(() => {
    for (let i = 0; i < 3; i++) {
      tone(1700 + i * 260, i * 0.055, 0.05, { type: 'triangle', vol: 0.12 });
      noise(i * 0.055, 0.04, 5000, 0.12, 3);
    }
  }),
  check: guard(() => {
    tone(150, 0, 0.09, { vol: 0.35, to: 90 });
    tone(150, 0.13, 0.09, { vol: 0.3, to: 90 });
  }),
  fold: guard(() => noise(0, 0.18, 900, 0.22, 0.7)),
  allIn: guard(() => {
    for (let i = 0; i < 6; i++) {
      tone(1500 + (i % 3) * 300, i * 0.05, 0.05, { type: 'triangle', vol: 0.12 });
      noise(i * 0.05, 0.04, 5200, 0.1, 3);
    }
    tone(110, 0, 0.35, { vol: 0.25, to: 60 });
  }),
  /** It is your turn. */
  turn: guard(() => {
    tone(880, 0, 0.14, { vol: 0.16 });
    tone(1320, 0.12, 0.24, { vol: 0.16 });
  }),
  tick: guard(() => tone(1100, 0, 0.04, { type: 'square', vol: 0.05 })),
  win: guard(() => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, { type: 'triangle', vol: 0.16 }));
    for (let i = 0; i < 4; i++) noise(0.4 + i * 0.05, 0.04, 5000, 0.12, 3);
  }),
  /** Someone else took the pot. */
  lose: guard(() => {
    tone(400, 0, 0.18, { vol: 0.1, to: 300 });
    noise(0.1, 0.08, 4000, 0.1, 3);
  }),
};

/**
 * Building blocks for cues that belong to a feature (such as each emote's own sound). They follow the mute switch and
 * the volume like every other cue.
 */
export const synth = {
  tone: (freq: number, at: number, dur: number, opts?: ToneOpts): void => {
    if (!muted) tone(freq, at, dur, opts);
  },
  noise: (at: number, dur: number, freq: number, vol?: number, q?: number): void => {
    if (!muted) noise(at, dur, freq, vol, q);
  },
};
