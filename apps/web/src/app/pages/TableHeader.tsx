import { useState } from 'react';
import { Check, ClipboardCheck, Crown, History, Info, Link2, LogOut, Settings, Smile } from 'lucide-react';
import type { EmoteId, TableView } from '@poker/table';
import { IconButton, Popover, VolumeControl } from '@/shared/ui';
import { EmotePicker } from '@/features/table';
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
  onEmote: (id: EmoteId) => void;
  emoteCooling: boolean;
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
          <div>
            <dt>Table code</dt>
            <dd className="u-code">{p.id}</dd>
          </div>
          {infoRows(p.view.settings, p.view.handNumber).map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
        <IconButton
          className={s.copy}
          icon={copied ? Check : Link2}
          label="Copy invite link"
          text={copied ? 'Copied!' : 'Copy invite link'}
          active={copied}
          onClick={copyLink}
        />
      </Popover>
      {p.view.you !== null && (
        <Popover icon={Smile} label="Emotes">
          {(close) => (
            <EmotePicker
              cooling={p.emoteCooling}
              onPick={(id) => {
                p.onEmote(id);
                close();
              }}
            />
          )}
        </Popover>
      )}
      <IconButton icon={History} label="History" onClick={p.onHistory} />
      {p.isHost && <IconButton icon={Crown} label="Host controls" onClick={p.onHost} />}
      <Popover icon={Settings} label="Settings">
        <div className={s.settings}>
          <span className={s.settingsTitle}>Sound</span>
          <VolumeControl
            volume={p.volume}
            muted={p.muted}
            onVolume={p.onVolume}
            onCommit={p.onVolumeCommit}
            onToggleMute={p.onToggleMute}
          />
        </div>
      </Popover>
      {p.view.you !== null && <IconButton icon={LogOut} label="Leave table" danger onClick={p.onLeave} />}
    </div>
  );
}
