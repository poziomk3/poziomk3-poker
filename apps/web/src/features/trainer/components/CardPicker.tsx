import type { Card } from '@poker/engine';
import { Button, CardText } from '@/shared/ui';
import { DECK_ROWS } from '../lib/cards';
import { useText } from '../messages';
import s from './Equity.module.css';

interface Props {
  /** Who the card is for, already in words ("you", "the board"). */
  target: string;
  /** Cards that are already somewhere and cannot be picked again. */
  used: ReadonlySet<Card>;
  onPick: (card: Card) => void;
  onDone: () => void;
}

/** All 52 cards, four rows of thirteen. Cards that are already in use are greyed out. */
export function CardPicker({ target, used, onPick, onDone }: Props) {
  const t = useText();
  return (
    <div className={s.picker} role="group" aria-label={t('picker.cards')}>
      <div className={s.pickerHead}>
        <b>{t('picker.title', { target })}</b>
        <Button variant="link" onClick={onDone}>
          {t('picker.done')}
        </Button>
      </div>
      {DECK_ROWS.map((row) => (
        <div className={s.pickerRow} key={row[0]}>
          {row.map((card) => (
            <button
              key={card}
              className={s.pickCard}
              aria-label={card}
              disabled={used.has(card)}
              onClick={() => onPick(card)}
            >
              <CardText card={card} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
