import { useState } from 'react';
import type { SeatView, TableView } from '@poker/table';
import { SettingsFields, type SettingsForm, fromSettings, toSettings } from './SettingsFields';
import { avatarColor } from './layout';
import type { useTable } from './useTable';

type Send = ReturnType<typeof useTable>['send'];

/** Host-only drawer: change the table rules at any time and remove players. */
export function HostPanel({ view, send, onClose }: { view: TableView; send: Send; onClose: () => void }) {
  const [form, setForm] = useState<SettingsForm>(() => fromSettings(view.settings));
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState<number | null>(null);
  const players = view.seats.filter((s): s is SeatView => !!s);
  const dirty = JSON.stringify(toSettings(form)) !== JSON.stringify(view.settings);
  const inHand = view.phase === 'hand';

  return (
    <aside className="history host">
      <header>
        <b>Host controls</b>
        <button className="link" onClick={onClose}>Close</button>
      </header>

      <section className="hsec">
        <h4>Table settings</h4>
        <form
          className="form compact"
          onSubmit={(e) => {
            e.preventDefault();
            send({ t: 'settings', settings: toSettings(form) });
            setSaved(true);
            window.setTimeout(() => setSaved(false), 2000);
          }}
        >
          <SettingsFields value={form} onChange={(f) => (setSaved(false), setForm(f))} />
          {inHand && <p className="note">The hand in progress keeps its blinds. Changes apply from the next hand. Nobody's chips change.</p>}
          <button className="btn raise" disabled={!dirty}>{saved ? 'Saved ✓' : 'Save settings'}</button>
        </form>
      </section>

      <section className="hsec">
        <h4>Players</h4>
        <ul className="plist-host">
          {players.map((p) => (
            <li key={p.playerId}>
              <span className="dot" style={{ background: avatarColor(p.name) }}>{p.name[0]?.toUpperCase()}</span>
              <span className="nm">
                {p.name}
                {p.playerId === view.hostId && <span className="tag">Host</span>}
                {p.leaving ? <span className="off">leaving after this hand</span> : !p.connected && <span className="off">offline</span>}
              </span>
              <span className="stk">{p.stack.toLocaleString()}</span>
              {p.playerId !== view.hostId && !p.leaving &&
                (confirm === p.index ? (
                  <span className="sure">
                    <button className="btn fold small" onClick={() => (send({ t: 'kick', seat: p.index }), setConfirm(null))}>Remove</button>
                    <button className="link" onClick={() => setConfirm(null)}>Cancel</button>
                  </span>
                ) : (
                  <button className="link danger" onClick={() => setConfirm(p.index)}>Remove</button>
                ))}
            </li>
          ))}
        </ul>
        <p className="note">
          {inHand ? 'Removing a player mid-hand folds their hand when their turn comes and takes their chips out of the game. ' : ''}
          Removed players cannot sit down again.
        </p>
      </section>
    </aside>
  );
}
