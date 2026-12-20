import { Panel, Segmented } from '@/shared/ui';
import type { Player } from '../hooks/usePlayer';
import type { Mode } from '../lib/setup';
import { useText } from '../messages';
import { CardSlots } from './CardSlots';
import { RangeEditor } from './RangeEditor';
import s from './Equity.module.css';

interface Props {
  name: string;
  player: Player;
  /** The card picker is open for this player. */
  picking: boolean;
  onPick: () => void;
}

/** One player of the matchup: pick an exact hand or build a range. */
export function PlayerPanel({ name, player, picking, onPick }: Props) {
  const t = useText();
  const options: { value: Mode; label: string }[] = [
    { value: 'hand', label: t('player.hand') },
    { value: 'range', label: t('player.range') },
  ];
  return (
    <Panel className={s.player}>
      <h2>{name}</h2>
      <Segmented label={t('player.mode')} value={player.mode} options={options} onChange={player.setMode} />
      {player.mode === 'hand' ? (
        <CardSlots
          cards={player.cards}
          size={2}
          active={picking}
          onPick={onPick}
          onRemove={(i) => player.setCards(player.cards.filter((_, k) => k !== i))}
        />
      ) : (
        <RangeEditor name={name} range={player.range} combos={player.combos.length} />
      )}
    </Panel>
  );
}
