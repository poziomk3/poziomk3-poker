import { useEffect, useRef } from 'react';
import type { TableView } from '@poker/table';
import { sounds } from '@/shared/audio';
import { soundCues, tickSecond } from '../lib/soundCues';

/** Plays cues by diffing consecutive table views. */
export function useGameSounds(view: TableView | null): void {
  const prev = useRef<TableView | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = view;
    for (const { cue, delay } of soundCues(before, view)) {
      if (delay === 0) sounds[cue]();
      else window.setTimeout(sounds[cue], delay);
    }
  }, [view]);
}

/** Ticks during the last 5 seconds of your own turn. */
export function useTurnTicks(view: TableView | null, now: number): void {
  const last = useRef<number | null>(null);
  useEffect(() => {
    const left = tickSecond(view, now);
    if (left === null) {
      last.current = null;
    } else if (last.current !== left) {
      last.current = left;
      sounds.tick();
    }
  }, [view, now]);
}
