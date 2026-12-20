import { useEffect } from 'react';

/** Calls `onKey` with the lower-cased key for plain key presses (not while typing in a field, not with modifiers). */
export function useHotkey(onKey: (key: string) => void, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      onKey(e.key.toLowerCase());
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, onKey]);
}
