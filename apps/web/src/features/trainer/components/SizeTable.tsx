import { cx } from '@/shared/lib';
import { sizeTable } from '../lib/formulas';
import { useText } from '../messages';
import { percent } from './BetCalculator';
import s from './Math.module.css';

/** The same numbers for the usual bet sizes; the row matching the typed bet is highlighted. */
export function SizeTable({ pot, bet }: { pot: number; bet: number | null }) {
  const t = useText();
  const rows = sizeTable(pot);
  return (
    <div className={s.tableWrap}>
      <h3>{t('sizes.title')}</h3>
      <table className={s.table}>
        <caption>{t('sizes.caption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('col.size')}</th>
            <th scope="col">{t('col.bet')}</th>
            <th scope="col">{t('col.equity')}</th>
            <th scope="col">{t('col.mdf')}</th>
            <th scope="col">{t('col.bluffs')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.size} className={cx(bet !== null && Math.abs(bet - row.bet) < 0.005 * pot && s.on)}>
              <th scope="row">{percent(t, Math.round(row.size * 100) / 100)}</th>
              <td>{t('fmt.number', { n: Math.round(row.bet * 100) / 100 })}</td>
              <td>{percent(t, row.math.requiredEquity)}</td>
              <td>{percent(t, row.math.mdf)}</td>
              <td>{percent(t, row.math.bluffShare)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
