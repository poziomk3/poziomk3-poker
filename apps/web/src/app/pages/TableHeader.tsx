import { useState } from 'react';
import { Check, ClipboardCheck, Crown, History, Info, Link2, LogOut, Settings } from 'lucide-react';
import type { TableView } from '@poker/table';
import { AmountModeControl, type AmountMode } from '@/shared/amounts';
import { IconButton, Popover, VolumeControl } from '@/shared/ui';
import { useText } from '../messages';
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
  amountMode: AmountMode;
  onAmountMode: (mode: AmountMode) => void;
  onHost: () => void;
  onHistory: () => void;
  review: { label: string; on: boolean; onClick: () => void };
  onLeave: () => void;
}

/** The strip above the table: code and review on the left, the table's tools as icons on the right. */
export function TableHeader(p: Props) {
  const t = useText();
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
        label={t('header.review')}
        text={p.review.label}
        muted={!p.review.on}
        onClick={p.review.onClick}
      />
      {!p.connected && <span className="u-error">{t('header.reconnecting')}</span>}
      <span className="u-spacer" />

      <Popover icon={Info} label={t('header.info')}>
        <dl className={s.info}>
          <div>
            <dt>{t('header.code')}</dt>
            <dd className="u-code">{p.id}</dd>
          </div>
          {infoRows(p.view.settings, p.view.handNumber, t).map((row) => (
            <div key={row.id}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
        <IconButton
          className={s.copy}
          icon={copied ? Check : Link2}
          label={t('header.copy')}
          text={copied ? t('header.copied') : t('header.copy')}
          active={copied}
          onClick={copyLink}
        />
      </Popover>
      <IconButton icon={History} label={t('header.history')} onClick={p.onHistory} />
      {p.isHost && <IconButton icon={Crown} label={t('header.host')} onClick={p.onHost} />}
      <Popover icon={Settings} label={t('header.settings')}>
        <div className={s.settings}>
          <span className={s.settingsTitle}>{t('header.sound')}</span>
          <VolumeControl
            volume={p.volume}
            muted={p.muted}
            onVolume={p.onVolume}
            onCommit={p.onVolumeCommit}
            onToggleMute={p.onToggleMute}
          />
          <span className={s.settingsTitle}>{t('header.amounts')}</span>
          <AmountModeControl mode={p.amountMode} onChange={p.onAmountMode} />
        </div>
      </Popover>
      {p.view.you !== null && <IconButton icon={LogOut} label={t('header.leave')} danger onClick={p.onLeave} />}
    </div>
  );
}
