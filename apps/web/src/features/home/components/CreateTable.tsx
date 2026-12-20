import { useState } from 'react';
import { createTable } from '@/shared/api';
import { navigate } from '@/shared/router';
import { Button, DEFAULT_FORM, SettingsForm, toSettings, type SettingsFormValue } from '@/shared/ui';

/** The "create a table" form: pick the rules, get a table link. */
export function CreateTable() {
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
      setError(err instanceof Error ? err.message : 'Failed');
      setBusy(false);
    }
  }

  return (
    <SettingsForm value={form} onChange={setForm} onSubmit={submit}>
      {error && <p className="u-error">{error}</p>}
      <Button variant="raise" disabled={busy}>
        {busy ? 'Creating…' : 'Create table'}
      </Button>
    </SettingsForm>
  );
}
