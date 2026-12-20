import { useCallback, useState } from 'react';
import { formatRange, parseRange } from '@poker/review';

export interface RangeInput {
  /** The hands chosen, from the grid or from the text. */
  classes: ReadonlySet<string>;
  /** What the text box shows. */
  text: string;
  /** Parts of the text that could not be read. The readable parts still count. */
  invalid: string[];
  setText: (text: string) => void;
  setClasses: (classes: Set<string>) => void;
}

/** A range that can be edited as text or on the grid, the two staying in step. */
export function useRangeInput(initial: string): RangeInput {
  const [start] = useState(() => parseRange(initial).classes);
  const [classes, setClassesState] = useState<ReadonlySet<string>>(start);
  const [text, setTextState] = useState(() => formatRange(start));
  const [invalid, setInvalid] = useState<string[]>([]);

  const setText = useCallback((value: string) => {
    const parsed = parseRange(value);
    setTextState(value);
    setInvalid(parsed.invalid);
    setClassesState(parsed.classes);
  }, []);
  const setClasses = useCallback((next: Set<string>) => {
    setClassesState(next);
    setTextState(formatRange(next));
    setInvalid([]);
  }, []);
  return { classes, text, invalid, setText, setClasses };
}
