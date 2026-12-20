import { type ActionKind, actionGradient, cx, rangeGrid } from '@/shared/lib';
import s from './ActionGrid.module.css';

interface Props {
  /** What the chart shows, read out by screen readers. */
  label: string;
  /** The actions, in the order `mix` lists them. `kind` picks the colour: fold, call or raise. */
  actions: readonly { name: string; kind: ActionKind }[];
  /** How often a hand takes each action, as shares from 0 to 1. */
  mix: (hand: string) => readonly number[];
  selected: string | null;
  /** Called when a hand is clicked, focused or hovered, so a detail panel can follow it. */
  onSelect: (hand: string) => void;
}

const GRID = rangeGrid();

/** The 13 x 13 chart of starting hands, each square split into one colour per action. Read only. */
export function ActionGrid({ label, actions, mix, selected, onSelect }: Props) {
  const kinds = actions.map((a) => a.kind);
  return (
    <div className={s.grid} role="group" aria-label={label}>
      {GRID.flat().map(({ hand }) => {
        const shares = mix(hand);
        const spoken = actions
          .map((a, i) => ({ name: a.name, pct: Math.round((shares[i] ?? 0) * 100) }))
          .filter((x) => x.pct > 0)
          .map((x) => `${x.name} ${x.pct}%`)
          .join(', ');
        return (
          <button
            key={hand}
            type="button"
            aria-label={`${hand}: ${spoken}`}
            aria-pressed={selected === hand}
            className={cx(s.cell, selected === hand && s.picked)}
            style={{ background: actionGradient(kinds, shares) }}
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
