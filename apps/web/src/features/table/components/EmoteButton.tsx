import { Smile } from 'lucide-react';
import type { EmoteId } from '@poker/table';
import { Popover } from '@/shared/ui';
import { EmotePicker } from './EmotePicker';
import { useText } from '../messages';
import s from './Emote.module.css';

interface Props {
  onPick: (id: EmoteId) => void;
  cooling: boolean;
}

/** The round button beside your own name plate that opens the emotes above it. */
export function EmoteButton({ onPick, cooling }: Props) {
  const t = useText();
  return (
    <Popover icon={Smile} label={t('emote.button')} placement="up" triggerClassName={s.emoteButton}>
      {(close) => (
        <EmotePicker
          cooling={cooling}
          onPick={(id) => {
            onPick(id);
            close();
          }}
        />
      )}
    </Popover>
  );
}
