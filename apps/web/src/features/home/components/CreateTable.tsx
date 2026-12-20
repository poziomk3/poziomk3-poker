import { useState } from 'react';
import { createTable, useErrorText } from '@/shared/api';
import { navigate } from '@/shared/router';
import { Button, DEFAULT_FORM, SettingsForm, toSettings, type SettingsFormValue } from '@/shared/ui';
import { useText } from '../messages';

/** The "create a table" form: pick the rules, get a table link. */
export function CreateTable() {
  const t = useText();
  const errorText = useErrorText();
  const [form, setForm] = useState<SettingsFormValue>(DEFAULT_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      navigate(`/t/${await createTable(toSettings(form))}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <SettingsForm value={form} onChange={setForm} onSubmit={submit}>
      {error && <p className="u-error">{error}</p>}
      <Button variant="raise" disabled={busy}>
        {busy ? t('play.create.busy') : t('play.create.submit')}
      </Button>
    </SettingsForm>
  );
}
