import { useState } from 'react';
import { Link } from '@/shared/router';
import { Panel, Segmented } from '@/shared/ui';
import { type Settings } from '../hooks/useDrill';
import { usePushFoldData } from '../hooks/usePushFoldData';
import type { Band } from '../lib/drill';
import { useText } from '../messages';
import { DrillSession } from './DrillSession';
import s from './Drill.module.css';

/** The push/fold drills page: the settings, and the session once the charts have loaded. */
export function Drills() {
  const t = useText();
  const solver = usePushFoldData();
  const [settings, setSettings] = useState<Settings>({ seat: 'both', depth: 'all' });

  const seats = [
    { value: 'both', label: t('dr.seat.both') },
    { value: 'sb', label: t('dr.seat.sb') },
    { value: 'bb', label: t('dr.seat.bb') },
  ] as const;
  const depths: { value: Band; label: string }[] = [
    { value: 'all', label: t('dr.depth.all') },
    { value: 'short', label: t('dr.depth.short') },
    { value: 'medium', label: t('dr.depth.medium') },
    { value: 'deep', label: t('dr.depth.deep') },
  ];

  return (
    <main className={s.page}>
      <Link href="/trainer" className={s.back}>
        ← {t('dr.back')}
      </Link>
      <header>
        <h1 className={s.title}>{t('dr.title')}</h1>
        <p className={s.lead}>{t('dr.lead')}</p>
      </header>

      <Panel className={s.settings}>
        <Segmented
          label={t('dr.seat')}
          value={settings.seat}
          options={seats}
          onChange={(seat) => setSettings({ ...settings, seat })}
        />
        <div className={s.depth}>
          <Segmented
            label={t('dr.depth')}
            value={settings.depth}
            options={depths}
            onChange={(depth) => setSettings({ ...settings, depth })}
          />
          <small className="u-muted">{t('dr.depth.hint')}</small>
        </div>
      </Panel>

      {solver ? <DrillSession solver={solver} settings={settings} /> : <p className="u-muted">{t('dr.loading')}</p>}
      <p className={s.note}>{t('dr.note')}</p>
    </main>
  );
}
