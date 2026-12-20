import { useState } from 'react';
import type { TableView } from '@poker/table';
import type { Send } from '@/shared/lib';
import { Button, Drawer, SettingsForm, fromSettings, toSettings, type SettingsFormValue } from '@/shared/ui';
import { PlayerList } from './PlayerList';
import s from './HostPanel.module.css';

/** Host-only drawer: change the table rules at any time and remove players. */
export function HostPanel({ view, send, onClose }: { view: TableView; send: Send; onClose: () => void }) {
  const [form, setForm] = useState<SettingsFormValue>(() => fromSettings(view.settings));
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(toSettings(form)) !== JSON.stringify(view.settings);
  const inHand = view.phase === 'hand';

  return (
    <Drawer title="Host controls" className={s.host} onClose={onClose}>
      <section className={s.hsec}>
        <h4>Table settings</h4>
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
          {inHand && (
            <p className={s.note}>
              The hand in progress keeps its blinds. Changes apply from the next hand. Nobody's chips change.
            </p>
          )}
          <Button variant="raise" disabled={!dirty}>
            {saved ? 'Saved ✓' : 'Save settings'}
          </Button>
        </SettingsForm>
      </section>

      <section className={s.hsec}>
        <h4>Players</h4>
        <PlayerList view={view} onKick={(seat) => send({ t: 'kick', seat })} />
        <p className={s.note}>
          {inHand
            ? 'Removing a player mid-hand folds their hand when their turn comes and takes their chips out of the game. '
            : ''}
          Removed players cannot sit down again.
        </p>
      </section>
    </Drawer>
  );
}
