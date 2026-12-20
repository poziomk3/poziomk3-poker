import type { Card } from '@poker/engine';
import { Button, Panel } from '@/shared/ui';
import { boardIsComplete } from '../lib/cards';
import { useText } from '../messages';
import { CardSlots } from './CardSlots';
import s from './Equity.module.css';

interface Props {
  board: readonly Card[];
  picking: boolean;
  onPick: () => void;
  onChange: (board: Card[]) => void;
}

/** The five board places, flop first. Leave them empty to see the odds before the flop. */
export function BoardInput({ board, picking, onPick, onChange }: Props) {
  const t = useText();
  const captions = [t('board.flop'), t('board.flop'), t('board.flop'), t('board.turn'), t('board.river')];
  return (
    <Panel className={s.board}>
      <div className={s.boardHead}>
        <h2>{t('board.title')}</h2>
        {board.length > 0 && (
          <Button variant="link" onClick={() => onChange([])}>
            {t('board.clear')}
          </Button>
        )}
      </div>
      <CardSlots
        cards={board}
        size={5}
        active={picking}
        captions={captions}
        onPick={onPick}
        onRemove={(i) => onChange(board.filter((_, k) => k !== i))}
      />
      {!boardIsComplete(board) && <p className="u-error">{t('board.incomplete')}</p>}
    </Panel>
  );
}
