import { useState } from 'react';
import { Check, ClipboardCheck, History, Info, Link2, LogOut, Settings } from 'lucide-react';
import type { TableView } from '@poker/table';
import { IconButton, Popover, VolumeControl } from '@/shared/ui';
import { infoRows } from './tableInfo';
import s from './TablePage.module.css';

interface Props {
  id: string;
  view: TableView;
  connected: boolean;
  link: string;
  isHost: boolean;
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolume: (volume: number) => void;
  onVolumeCommit: () => void;
  onHost: () => void;
  onHistory: () => void;
  review: { label: string; on: boolean; onClick: () => void };
  onLeave: () => void;
}

/** The strip above the table: code and review on the left, the table's tools as icons on the right. */
export function TableHeader(p: Props) {
  const [copied, setCopied] = useState(false);
  const copyLink = () => {
    void navigator.clipboard?.writeText(p.link);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className={s.tableHead}>
      <span className="u-code" title="Table code">
        {p.id}
      </span>
      <IconButton
        icon={ClipboardCheck}
        label="Private post-hand review: your decisions checked against pot odds"
        text={p.review.label}
        muted={!p.review.on}
        onClick={p.review.onClick}
      />
      {!p.connected && <span className="u-error">Reconnecting…</span>}
      <span className="u-spacer" />

      <Popover icon={Info} label="Table info">
        <dl className={s.info}>
          {infoRows(p.view.settings, p.view.handNumber).map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </Popover>
      <IconButton
        icon={copied ? Check : Link2}
        label={copied ? 'Copied!' : 'Copy invite link'}
        active={copied}
        onClick={copyLink}
      />
      <IconButton icon={History} label="History" onClick={p.onHistory} />
      {p.isHost && <IconButton icon={Settings} label="Host controls" onClick={p.onHost} />}
      <VolumeControl
        volume={p.volume}
        muted={p.muted}
        onVolume={p.onVolume}
        onCommit={p.onVolumeCommit}
        onToggleMute={p.onToggleMute}
      />
      {p.view.you !== null && <IconButton icon={LogOut} label="Leave table" danger onClick={p.onLeave} />}
    </div>
  );
}
