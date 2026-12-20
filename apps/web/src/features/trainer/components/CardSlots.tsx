import type { Card } from '@poker/engine';
import { PlayingCard } from '@/shared/ui';
import { cx } from '@/shared/lib';
import { useText } from '../messages';
import s from './Equity.module.css';

interface Props {
  cards: readonly Card[];
  /** How many cards fit. */
  size: number;
  /** This group is the one the card picker is filling. */
  active: boolean;
  onPick: () => void;
  onRemove: (index: number) => void;
  /** Small labels under the slots, such as Flop, Flop, Flop, Turn, River. */
  captions?: readonly string[];
}

/** A row of card places: a picked card can be clicked to take it away, an empty place opens the picker. */
export function CardSlots({ cards, size, active, onPick, onRemove, captions }: Props) {
  const t = useText();
  return (
    <div className={s.slots}>
      {Array.from({ length: size }, (_, i) => {
        const card = cards[i];
        return (
          <div className={s.slotWrap} key={i}>
            {card ? (
              <button className={s.slot} aria-label={t('slot.remove', { card })} onClick={() => onRemove(i)}>
                <PlayingCard card={card} size="md" />
              </button>
            ) : (
              <button
                className={cx(s.slot, s.empty, active && i === cards.length && s.next)}
                aria-label={t('slot.pick')}
                onClick={onPick}
              >
                +
              </button>
            )}
            {captions && <small>{captions[i]}</small>}
          </div>
        );
      })}
    </div>
  );
}
