import { useState } from 'react';
import { FrequencyGrid, Panel, Segmented } from '@/shared/ui';
import { Link } from '@/shared/router';
import { usePushFoldData } from '../hooks/usePushFoldData';
import { percent } from '../lib/format';
import { shareOfAllHands } from '../lib/pushFold';
import { useText } from '../messages';
import { HandDetail } from './HandDetail';
import s from './PushFold.module.css';

type Role = 'sb' | 'bb';

/** The heads-up push-or-fold equilibrium: pick a stack and a seat, and see the range as a chart. */
export function PushFoldCharts() {
  const t = useText();
  const solver = usePushFoldData();
  const [stack, setStack] = useState(10);
  const [role, setRole] = useState<Role>('sb');
  const [hand, setHand] = useState<string | null>(null);

  const roles: { value: Role; label: string }[] = [
    { value: 'sb', label: t('pf.role.sb') },
    { value: 'bb', label: t('pf.role.bb') },
  ];
  const chart = solver?.chartAt(stack);
  const freq = chart ? (role === 'sb' ? chart.push : chart.call) : [];
  const evs = chart ? (role === 'sb' ? chart.evPush : chart.evCall) : [];
  const at = (name: string) => solver?.classIndex(name) ?? -1;

  return (
    <main className={s.page}>
      <Link href="/trainer" className={s.back}>
        ← {t('pf.back')}
      </Link>
      <header>
        <h1 className={s.title}>{t('pf.title')}</h1>
        <p className={s.lead}>{t('pf.lead')}</p>
      </header>

      <Panel className={s.controls}>
        <label className={s.stack}>
          <span>
            {t('pf.stack')}: <b>{t('pf.stackValue', { n: stack })}</b>
          </span>
          <input
            type="range"
            min={1}
            max={20}
            step={0.5}
            value={stack}
            aria-label={t('pf.stack')}
            onChange={(e) => setStack(Number(e.target.value))}
          />
        </label>
        <Segmented label={t('pf.role')} value={role} options={roles} onChange={setRole} />
      </Panel>

      {!solver || !chart ? (
        <p className="u-muted">{t('pf.loading')}</p>
      ) : (
        <div className={s.body}>
          <div className={s.chart}>
            <FrequencyGrid
              label={t(role === 'sb' ? 'pf.grid.sb' : 'pf.grid.bb')}
              frequency={(h) => freq[at(h)] ?? 0}
              selected={hand}
              onSelect={setHand}
            />
            <p className={s.summary}>
              {t(role === 'sb' ? 'pf.summary.sb' : 'pf.summary.bb', {
                percent: percent(t, shareOfAllHands(solver.PUSH_FOLD.classes, freq)),
              })}
            </p>
            <p className={s.legend}>{t('pf.legend')}</p>
          </div>
          <HandDetail
            hand={hand}
            role={role}
            frequency={hand ? (freq[at(hand)] ?? 0) : 0}
            ev={hand ? (evs[at(hand)] ?? 0) : 0}
          />
        </div>
      )}

      <Panel>
        <h2>{t('pf.notes.title')}</h2>
        <ul className={s.notes}>
          <li>{t('pf.notes.setup')}</li>
          <li>{t('pf.notes.chips')}</li>
          <li>{t('pf.notes.solved')}</li>
        </ul>
      </Panel>
    </main>
  );
}
