import { useMemo, useState } from 'react';
import { Link } from '@/shared/router';
import { ActionGrid, Panel, Segmented } from '@/shared/ui';
import { usePushFoldData } from '../hooks/usePushFoldData';
import { SCENARIOS, type ScenarioId, spotFor } from '../lib/rangeStudy';
import { useText } from '../messages';
import { RangeDetail } from './RangeDetail';
import { RangePanel } from './RangePanel';
import s from './RangeStudy.module.css';

/** The range explorer: choose a spot and a stack, read the range off the chart, hover a hand for its numbers. */
export function RangeStudy() {
  const t = useText();
  const solver = usePushFoldData();
  const [id, setId] = useState<ScenarioId>('hu-sb');
  const [stack, setStack] = useState(10);
  const [hand, setHand] = useState<string | null>(null);

  const scenario = SCENARIOS.find((x) => x.id === id)!;
  const spot = useMemo(() => (solver ? spotFor(solver, id, stack) : null), [solver, id, stack]);
  const names = scenario.actions.map((a) => ({ name: t(`rs.action.${a.id}`), kind: a.kind }));
  const at = (h: string) => spot?.classes.indexOf(h) ?? -1;

  return (
    <main className={s.page}>
      <Link href="/trainer" className={s.back}>
        ← {t('rs.back')}
      </Link>
      <header>
        <h1 className={s.title}>{t('rs.title')}</h1>
        <p className={s.lead}>{t('rs.lead')}</p>
      </header>

      <Panel className={s.controls}>
        <Segmented
          label={t('rs.spot')}
          value={id}
          options={SCENARIOS.map((x) => ({ value: x.id, label: t(`rs.spot.${x.id}`) }))}
          onChange={setId}
        />
        <label className={s.stack}>
          <span>
            {t('rs.stack')}: <b>{t('rs.stackValue', { n: stack })}</b>
          </span>
          <input
            type="range"
            min={1}
            max={20}
            step={0.5}
            value={stack}
            aria-label={t('rs.stack')}
            onChange={(e) => setStack(Number(e.target.value))}
          />
        </label>
      </Panel>

      {!spot ? (
        <p className="u-muted">{t('rs.loading')}</p>
      ) : (
        <div className={s.body}>
          <div className={s.chart}>
            <ActionGrid
              label={t('rs.grid', { spot: t(`rs.spot.${id}`) })}
              actions={names}
              mix={(h) => spot.freq.map((f) => f[at(h)] ?? 0)}
              selected={hand}
              onSelect={setHand}
            />
            <ul className={s.legend}>
              {names.map((a) => (
                <li key={a.name} data-kind={a.kind}>
                  {a.name}
                </li>
              ))}
            </ul>
          </div>
          <div className={s.side}>
            <RangeDetail hand={hand} scenario={scenario} spot={spot} />
            <RangePanel scenario={scenario} spot={spot} />
          </div>
        </div>
      )}

      <Panel>
        <h2>{t('rs.coverage.title')}</h2>
        <p>{t('rs.coverage.have')}</p>
        <p className="u-muted">{t('rs.coverage.missing')}</p>
      </Panel>
    </main>
  );
}
