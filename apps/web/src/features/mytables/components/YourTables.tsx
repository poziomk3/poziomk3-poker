import { X } from 'lucide-react';
import { IconButton, LinkButton, Panel, Tag } from '@/shared/ui';
import type { RememberedTable } from '../lib/remembered';
import s from './YourTables.module.css';

interface Props {
  tables: RememberedTable[];
  onForget: (id: string) => void;
}

/** The tables you have been to, with a way back into each. Renders nothing when there are none. */
export function YourTables({ tables, onForget }: Props) {
  if (!tables.length) return null;
  return (
    <section id="your-tables" className={s.section} aria-labelledby="your-tables-title">
      <h2 id="your-tables-title" className={s.title}>
        Your tables
      </h2>
      <ul className={s.list}>
        {tables.map((t) => (
          <li key={t.id}>
            <Panel className={s.card}>
              <div className={s.info}>
                <span className={s.code}>{t.id}</span>
                {t.host && <Tag>Host</Tag>}
                <small className="u-muted">
                  Blinds {t.blinds.small}/{t.blinds.big}
                </small>
              </div>
              <LinkButton variant="gold" small href={`/t/${t.id}`}>
                Back to table
              </LinkButton>
              <IconButton icon={X} label={`Forget table ${t.id}`} danger onClick={() => onForget(t.id)} />
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  );
}
