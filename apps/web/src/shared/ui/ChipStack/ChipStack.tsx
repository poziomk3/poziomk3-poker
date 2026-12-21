import { useAmounts } from '@/shared/amounts';
import { POT_PILE, breakdown } from '@/shared/lib';
import s from './ChipStack.module.css';

function Chip({ color }: { color: string }) {
  return <i className={s.chip} style={{ ['--chip' as string]: color }} />;
}

/** A pile of chips worth `amount`, with an optional amount label. `pot` draws the larger pile for the middle. */
export function ChipStack({ amount, label = true, pot }: { amount: number; label?: boolean; pot?: boolean }) {
  const { format } = useAmounts();
  if (amount <= 0) return null;
  return (
    <div className={s.chipstack}>
      <div className={s.columns}>
        {breakdown(amount, pot ? POT_PILE : undefined).map((col) => (
          <div className={s.column} key={col.v}>
            {Array.from({ length: col.count }, (_, i) => (
              <Chip key={i} color={col.c} />
            ))}
          </div>
        ))}
      </div>
      {label && <span className={s.amount}>{format(amount)}</span>}
    </div>
  );
}
