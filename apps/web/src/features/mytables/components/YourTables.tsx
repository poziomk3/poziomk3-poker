import { X } from 'lucide-react';
import { IconButton, LinkButton, Panel, Tag } from '@/shared/ui';
import type { RememberedTable } from '../lib/remembered';
import { useText } from '../messages';
import s from './YourTables.module.css';

interface Props {
  tables: RememberedTable[];
  onForget: (id: string) => void;
}

/** The tables you have been to, with a way back into each. Renders nothing when there are none. */
export function YourTables({ tables, onForget }: Props) {
  const text = useText();
  if (!tables.length) return null;
  return (
    <section id="your-tables" className={s.section} aria-labelledby="your-tables-title">
      <h2 id="your-tables-title" className={s.title}>
        {text('title')}
      </h2>
      <ul className={s.list}>
        {tables.map((t) => (
          <li key={t.id}>
            <Panel className={s.card}>
              <div className={s.info}>
                <span className={s.code}>{t.id}</span>
                {t.host && <Tag>{text('host')}</Tag>}
                <small className="u-muted">{text('blinds', { small: t.blinds.small, big: t.blinds.big })}</small>
              </div>
              <LinkButton variant="gold" small href={`/t/${t.id}`}>
                {text('back')}
              </LinkButton>
              <IconButton icon={X} label={text('forget', { id: t.id })} danger onClick={() => onForget(t.id)} />
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  );
}
