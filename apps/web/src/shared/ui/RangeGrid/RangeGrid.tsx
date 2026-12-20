import { type PointerEvent, useRef } from 'react';
import { cx, rangeGrid } from '@/shared/lib';
import s from './RangeGrid.module.css';

interface Props {
  /** What the grid is for, read out by screen readers. */
  label: string;
  /** The starting hands that are chosen: `AA`, `AKs`, `T9o`... */
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
}

const GRID = rangeGrid();

/** The 13 x 13 chart of starting hands. Click a hand to pick it, or press and drag to pick or clear many. */
export function RangeGrid({ label, selected, onChange }: Props) {
  // While dragging, every cell the pointer passes gets the same treatment as the one it started on.
  const paint = useRef<{ on: boolean; work: Set<string>; last: string } | null>(null);

  const apply = (hand: string) => {
    const p = paint.current;
    if (!p || p.last === hand) return;
    p.last = hand;
    if (p.on) p.work.add(hand);
    else p.work.delete(hand);
    onChange(new Set(p.work));
  };

  const start = (hand: string) => {
    const on = !selected.has(hand);
    paint.current = { on, work: new Set(selected), last: '' };
    apply(hand);
  };

  const handUnder = (e: PointerEvent) =>
    (document.elementFromPoint?.(e.clientX, e.clientY) as HTMLElement | null)?.dataset.hand;

  return (
    <div
      className={s.grid}
      role="group"
      aria-label={label}
      onPointerMove={(e) => {
        const hand = paint.current ? handUnder(e) : undefined;
        if (hand) apply(hand);
      }}
      onPointerUp={() => (paint.current = null)}
      onPointerCancel={() => (paint.current = null)}
      onPointerLeave={() => (paint.current = null)}
    >
      {GRID.flat().map(({ hand }) => (
        <button
          key={hand}
          type="button"
          data-hand={hand}
          aria-pressed={selected.has(hand)}
          className={cx(
            s.cell,
            hand.length === 2 ? s.pair : hand[2] === 's' ? s.suited : s.offsuit,
            selected.has(hand) && s.on,
          )}
          onPointerDown={(e) => {
            if (e.button === 0) start(hand);
          }}
          // A mouse or touch press is handled above; a click with no detail comes from the keyboard.
          onClick={(e) => {
            if (e.detail === 0) {
              start(hand);
              paint.current = null;
            }
          }}
        >
          {hand}
        </button>
      ))}
    </div>
  );
}
