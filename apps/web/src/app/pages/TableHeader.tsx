import { useState } from 'react';
import type { TableView } from '@poker/table';
import { Button, VolumeControl } from '@/shared/ui';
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
  review: { label: string; onClick: () => void };
  onLeave: () => void;
}

/** The strip above the table: code, rules summary and the table-level buttons. */
export function TableHeader(p: Props) {
  const [copied, setCopied] = useState(false);
  const { blinds, turnSeconds, startingStack } = p.view.settings;
  return (
    <div className={s.tableHead}>
      <span className="u-code">{p.id}</span>
      <span>
        Blinds {blinds.small}/{blinds.big} · {turnSeconds}s · {startingStack.toLocaleString()} chips
      </span>
      <span className="u-spacer" />
      {!p.connected && <span className="u-error">Reconnecting…</span>}
      <VolumeControl
        volume={p.volume}
        muted={p.muted}
        onVolume={p.onVolume}
        onCommit={p.onVolumeCommit}
        onToggleMute={p.onToggleMute}
      />
      {p.isHost && (
        <Button variant="link" onClick={p.onHost}>
          Host controls
        </Button>
      )}
      <Button variant="link" onClick={p.onHistory}>
        History
      </Button>
      <Button
        variant="link"
        title="Private post-hand review: your decisions checked against pot odds"
        onClick={p.review.onClick}
      >
        {p.review.label}
      </Button>
      <Button
        variant="link"
        onClick={() => {
          void navigator.clipboard?.writeText(p.link);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? 'Copied!' : 'Copy invite link'}
      </Button>
      {p.view.you !== null && (
        <Button variant="link" onClick={p.onLeave}>
          Leave table
        </Button>
      )}
    </div>
  );
}
