import { Button, Panel } from '@/shared/ui';
import { percent, round2 } from '../lib/format';
import type { Stats } from '../lib/drill';
import { useText } from '../messages';
import s from './Drill.module.css';

/** The session score: hands played, how many were right, the big blinds given up and the streaks. */
export function DrillStats({ stats, onReset }: { stats: Stats; onReset: () => void }) {
  const t = useText();
  const none = t('dr.stat.none');
  const rows: [string, string][] = [
    [t('dr.stat.hands'), String(stats.hands)],
    [t('dr.stat.correct'), stats.hands ? percent(t, stats.correct / stats.hands) : none],
    [t('dr.stat.lost'), stats.hands ? String(round2(stats.lost)) : none],
    [t('dr.stat.streak'), String(stats.streak)],
    [t('dr.stat.best'), String(stats.best)],
  ];
  return (
    <Panel className={s.stats}>
      <h2>{t('dr.stats')}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="link" disabled={stats.hands === 0} onClick={onReset}>
        {t('dr.reset')}
      </Button>
    </Panel>
  );
}
