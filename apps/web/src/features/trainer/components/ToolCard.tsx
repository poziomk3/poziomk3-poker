import type { LucideIcon } from 'lucide-react';
import { Link } from '@/shared/router';
import { Tag } from '@/shared/ui';
import { cx } from '@/shared/lib';
import type { ToolId } from '../lib/tools';
import { useText } from '../messages';
import s from './Hub.module.css';

interface Props {
  id: ToolId;
  icon: LucideIcon;
  open: boolean;
}

/** One tool on the hub: a link when it can be used, a dimmed card marked "Soon" when it cannot yet. */
export function ToolCard({ id, icon: Icon, open }: Props) {
  const t = useText();
  const body = (
    <>
      <span className={s.head}>
        <Icon className={s.icon} size={22} aria-hidden="true" />
        <h2>{t(`tool.${id}.title`)}</h2>
        {!open && <Tag>{t('tool.soon')}</Tag>}
      </span>
      <p>{t(`tool.${id}.text`)}</p>
      {open && <span className={s.open}>{t('tool.open')} →</span>}
    </>
  );
  return open ? (
    <Link href={`/trainer/${id}`} className={s.card}>
      {body}
    </Link>
  ) : (
    <div className={cx(s.card, s.soon)}>{body}</div>
  );
}
