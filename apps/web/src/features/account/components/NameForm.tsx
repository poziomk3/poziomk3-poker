import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui';
import s from './Account.module.css';

interface Props {
  name: string;
  busy: boolean;
  onSave: (name: string) => void;
}

/** Changes the name other players see at the table. */
export function NameForm({ name, busy, onSave }: Props) {
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  const next = draft.trim();
  return (
    <form
      className={s.nameForm}
      onSubmit={(e) => {
        e.preventDefault();
        if (next && next !== name) onSave(next);
      }}
    >
      <label className={s.field}>
        <span>Display name</span>
        <input value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} />
        <small className="u-muted">Other players see this at the table. Up to 20 characters.</small>
      </label>
      <Button variant="gold" disabled={busy || !next || next === name}>
        Save name
      </Button>
    </form>
  );
}
