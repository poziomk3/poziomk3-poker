import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui';
import { useText } from '../messages';
import s from './Account.module.css';

interface Props {
  name: string;
  busy: boolean;
  onSave: (name: string) => void;
}

/** Changes the name other players see at the table. */
export function NameForm({ name, busy, onSave }: Props) {
  const t = useText();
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
        <span>{t('name.label')}</span>
        <input value={draft} maxLength={20} onChange={(e) => setDraft(e.target.value)} />
        <small className="u-muted">{t('name.hint')}</small>
      </label>
      <Button variant="gold" disabled={busy || !next || next === name}>
        {t('name.save')}
      </Button>
    </form>
  );
}
