import { useState } from 'react';
import type { SeatView, TableView } from '@poker/table';
import { useAmounts } from '@/shared/amounts';
import { Avatar, Button, Tag } from '@/shared/ui';
import { useText } from '../messages';
import s from './HostPanel.module.css';

/** Seated players with a two-step "Remove" (the host cannot remove themselves). */
export function PlayerList({ view, onKick }: { view: TableView; onKick: (seat: number) => void }) {
  const t = useText();
  const { format } = useAmounts();
  const [confirm, setConfirm] = useState<number | null>(null);
  const players = view.seats.filter((seat): seat is SeatView => !!seat);
  return (
    <ul className={s.plistHost}>
      {players.map((p) => (
        <li key={p.playerId}>
          <Avatar name={p.name} playerId={p.playerId} size="xs" />
          <span className={s.nm}>
            {p.name}
            {p.playerId === view.hostId && <Tag>{t('host')}</Tag>}
            {p.leaving ? (
              <span className={s.off}>{t('leaving')}</span>
            ) : (
              !p.connected && <span className={s.off}>{t('offline')}</span>
            )}
          </span>
          <span className={s.stk}>{format(p.stack)}</span>
          {p.playerId !== view.hostId &&
            !p.leaving &&
            (confirm === p.index ? (
              <span className={s.sure}>
                <Button
                  variant="fold"
                  small
                  onClick={() => {
                    onKick(p.index);
                    setConfirm(null);
                  }}
                >
                  {t('remove')}
                </Button>
                <Button variant="link" onClick={() => setConfirm(null)}>
                  {t('cancel')}
                </Button>
              </span>
            ) : (
              <Button variant="link" danger onClick={() => setConfirm(p.index)}>
                {t('remove')}
              </Button>
            ))}
        </li>
      ))}
    </ul>
  );
}
