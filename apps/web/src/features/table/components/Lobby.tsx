import type { SeatView, TableView } from '@poker/table';
import { type Send } from '@/shared/lib';
import { Avatar, Button, Panel, Tag } from '@/shared/ui';
import { useText } from '../messages';
import s from './Lobby.module.css';

interface Props {
  view: TableView;
  /** Display name of the signed-in user, used when taking a seat. */
  userName: string;
  isHost: boolean;
  send: Send;
  link: string;
}

/** The waiting room before the first hand: invite link, who is seated, start button. */
export function Lobby({ view, userName, isHost, send, link }: Props) {
  const t = useText();
  const players = view.seats.filter((seat): seat is SeatView => !!seat);
  return (
    <Panel className={s.lobby}>
      <h2>{t('lobby.title')}</h2>
      <p className="u-muted">{t('lobby.share')}</p>
      <input className={s.share} readOnly value={link} onFocus={(e) => e.target.select()} />
      <ul className={s.players}>
        {players.map((p) => (
          <li key={p.index} className="u-slide-in">
            <Avatar name={p.name} playerId={p.playerId} />
            {p.name}
            {p.playerId === view.hostId && <Tag>{t('lobby.host')}</Tag>}
            {!p.connected && <small className="u-muted"> {t('lobby.offline')}</small>}
          </li>
        ))}
      </ul>
      {view.you === null && (
        <Button variant="call" onClick={() => send({ t: 'join', name: userName })}>
          {t('lobby.sit')}
        </Button>
      )}
      {isHost ? (
        <Button variant="raise" disabled={players.length < 2} onClick={() => send({ t: 'start' })}>
          {players.length < 2 ? t('lobby.needSecond') : t('lobby.start')}
        </Button>
      ) : (
        <p className="u-muted">{t('lobby.waitHost')}</p>
      )}
    </Panel>
  );
}
