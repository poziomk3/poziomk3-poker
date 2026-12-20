import { Volume1, Volume2, VolumeX } from 'lucide-react';
import { cx } from '@/shared/lib';
import { useText } from '../messages';
import s from './VolumeControl.module.css';

interface Props {
  /** Slider position from 0 to 1. */
  volume: number;
  muted: boolean;
  onVolume: (volume: number) => void;
  /** The slider was released: a good moment to play a sample sound. */
  onCommit?: () => void;
  onToggleMute: () => void;
}

/** A speaker button that mutes, with a volume slider beside it. */
export function VolumeControl({ volume, muted, onVolume, onCommit, onToggleMute }: Props) {
  const t = useText();
  const silent = muted || volume === 0;
  return (
    <div className={s.volume}>
      <button
        className={s.speaker}
        onClick={onToggleMute}
        title={muted ? t('volume.unmute') : t('volume.mute')}
        aria-label={muted ? t('volume.unmute') : t('volume.mute')}
        aria-pressed={muted}
      >
        {silent ? (
          <VolumeX size={17} aria-hidden="true" />
        ) : volume < 0.5 ? (
          <Volume1 size={17} aria-hidden="true" />
        ) : (
          <Volume2 size={17} aria-hidden="true" />
        )}
      </button>
      <input
        className={cx(s.slider, silent && s.off)}
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(volume * 100)}
        style={{ ['--pct' as string]: `${silent ? 0 : Math.round(volume * 100)}%` }}
        aria-label={t('volume.label')}
        onChange={(e) => onVolume(Number(e.target.value) / 100)}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
    </div>
  );
}
