import { breakdown } from '../lib/chips';
import s from './Chips.module.css';

function Chip({ color }: { color: string }) {
  return <i className={s.chip} style={{ ['--chip' as string]: color }} />;
}

/** A pile of chips worth `amount`, with an optional amount label. */
export function ChipStack({ amount, label = true }: { amount: number; label?: boolean }) {
  if (amount <= 0) return null;
  return (
    <div className={s.chipstack}>
      <div className={s.columns}>
        {breakdown(amount).map((col) => (
          <div className={s.column} key={col.v}>
            {Array.from({ length: col.count }, (_, i) => (
              <Chip key={i} color={col.c} />
            ))}
          </div>
        ))}
      </div>
      {label && <span className={s.amount}>{amount.toLocaleString()}</span>}
    </div>
  );
}
