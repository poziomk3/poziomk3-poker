import { cx, rangeGrid } from '@/shared/lib';
import s from './FrequencyGrid.module.css';

interface Props {
  /** What the grid shows, read out by screen readers. */
  label: string;
  /** How often each hand is played, from 0 to 1. */
  frequency: (hand: string) => number;
  /** The hand to highlight, if any. */
  selected: string | null;
  /** Called when a hand is clicked, focused or hovered, so a detail panel can follow it. */
  onSelect: (hand: string) => void;
}

const GRID = rangeGrid();

/** The 13 x 13 chart of starting hands, each filled from the bottom by how often it is played. Read only. */
export function FrequencyGrid({ label, frequency, selected, onSelect }: Props) {
  return (
    <div className={s.grid} role="group" aria-label={label}>
      {GRID.flat().map(({ hand }) => {
        const share = Math.round(frequency(hand) * 100);
        return (
          <button
            key={hand}
            type="button"
            aria-label={`${hand}, ${share}%`}
            aria-pressed={selected === hand}
            className={cx(s.cell, share > 50 && s.dark, selected === hand && s.picked)}
            style={{ ['--fill' as string]: `${share}%` }}
            onClick={() => onSelect(hand)}
            onPointerEnter={() => onSelect(hand)}
            onFocus={() => onSelect(hand)}
          >
            {hand}
          </button>
        );
      })}
    </div>
  );
}
