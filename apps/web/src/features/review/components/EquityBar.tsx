import { pct } from '../lib/format';
import { useText } from '../messages';
import s from './Review.module.css';

/** Your equity as a bar, with a marker where the pot odds say you need to be. */
export function EquityBar({ equity, required }: { equity: number; required: number | null }) {
  const t = useText();
  return (
    <div
      className={s.eqbar}
      title={
        required !== null
          ? t('equity.titleNeeded', { equity: pct(equity), needed: pct(required) })
          : t('equity.title', { equity: pct(equity) })
      }
    >
      <div className={s.fill} style={{ width: `${equity * 100}%` }} />
      {required !== null && <div className={s.need} style={{ left: `${required * 100}%` }} />}
      <span>{pct(equity)}</span>
    </div>
  );
}
