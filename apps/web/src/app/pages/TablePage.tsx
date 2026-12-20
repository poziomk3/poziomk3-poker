import { useEffect, useState } from 'react';
import { type User, tableExists } from '@/shared/api';
import { navigate } from '@/shared/router';
import { Button } from '@/shared/ui';
import { Identify } from '@/features/table';
import { useText } from '../messages';
import { LiveTable } from './LiveTable';

/** Resolves a table link: unknown table, guest identification, or the live table. */
export function TablePage({ id, user, onUser }: { id: string; user: User | null; onUser: (u: User) => void }) {
  const t = useText();
  const [exists, setExists] = useState<boolean | null>(null);
  useEffect(() => {
    tableExists(id).then(setExists, () => setExists(false));
  }, [id]);

  if (exists === null) return <div className="u-center u-muted">{t('table.loading')}</div>;
  if (!exists)
    return (
      <div className="u-center">
        <p>{t('table.missing', { id })}</p>
        <Button variant="check" onClick={() => navigate('/')}>
          {t('table.back')}
        </Button>
      </div>
    );
  if (!user) return <Identify id={id} onUser={onUser} />;
  return <LiveTable id={id} user={user} />;
}
