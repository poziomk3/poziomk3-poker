import { Eye } from 'lucide-react';
import { Button } from '@/shared/ui';
import { useText } from '../messages';
import s from './ShowCards.module.css';

interface Props {
  /** Which of your cards (0 = left, 1 = right) everyone already sees. */
  shown: number[];
  onShow: (cards: number[]) => void;
}

/**
 * Turn your cards face up after the hand. All three buttons stay put: a card you have shown only greys out its own
 * button, so the one you want next is never moved from under your cursor.
 */
export function ShowCards({ shown, onShow }: Props) {
  const t = useText();
  const left = shown.includes(0);
  const right = shown.includes(1);
  return (
    <div className={s.show} role="group" aria-label={t('show.title')}>
      <span className={s.caption}>
        <Eye aria-hidden="true" />
        {t('show.title')}
      </span>
      <div className={s.buttons}>
        <Button variant="gold" disabled={left && right} onClick={() => onShow([0, 1])}>
          {t('show.both')}
        </Button>
        <Button variant="gold" disabled={left} onClick={() => onShow([0])}>
          {t('show.left')}
        </Button>
        <Button variant="gold" disabled={right} onClick={() => onShow([1])}>
          {t('show.right')}
        </Button>
      </div>
    </div>
  );
}
