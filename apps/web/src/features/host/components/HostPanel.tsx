import { useState } from 'react';
import type { TableView } from '@poker/table';
import type { Send } from '@/shared/lib';
import { Button, Drawer, SettingsForm, fromSettings, toSettings, type SettingsFormValue } from '@/shared/ui';
import { useText } from '../messages';
import { PlayerList } from './PlayerList';
import s from './HostPanel.module.css';

/** Host-only drawer: change the table rules at any time and remove players. */
export function HostPanel({ view, send, onClose }: { view: TableView; send: Send; onClose: () => void }) {
  const t = useText();
  const [form, setForm] = useState<SettingsFormValue>(() => fromSettings(view.settings));
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(toSettings(form)) !== JSON.stringify(view.settings);
  const inHand = view.phase === 'hand';

  return (
    <Drawer title={t('title')} className={s.host} onClose={onClose}>
      <section className={s.hsec}>
        <h4>{t('settings')}</h4>
        <SettingsForm
          compact
          value={form}
          onChange={(f) => (setSaved(false), setForm(f))}
          onSubmit={(e) => {
            e.preventDefault();
            send({ t: 'settings', settings: toSettings(form) });
            setSaved(true);
            window.setTimeout(() => setSaved(false), 2000);
          }}
        >
          {inHand && <p className={s.note}>{t('settings.inHand')}</p>}
          <Button variant="raise" disabled={!dirty}>
            {saved ? t('settings.saved') : t('settings.save')}
          </Button>
        </SettingsForm>
      </section>

      <section className={s.hsec}>
        <h4>{t('players')}</h4>
        <PlayerList view={view} onKick={(seat) => send({ t: 'kick', seat })} />
        <p className={s.note}>{inHand ? `${t('players.inHand')} ${t('players.note')}` : t('players.note')}</p>
      </section>
    </Drawer>
  );
}
