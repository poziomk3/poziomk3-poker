import type { HandReview } from '@poker/review';
import { cx } from '@/shared/lib';
import { Button, CardText, Drawer } from '@/shared/ui';
import { useText } from '../messages';
import { DecisionCard } from './DecisionCard';
import { ShowdownCard } from './ShowdownCard';
import s from './Review.module.css';

interface Props {
  number: number;
  review: HandReview;
  onClose: () => void;
  onDisable: () => void;
}

/** Drawer with the private post-hand review: every decision you made, rated against pot odds. */
export function ReviewPanel({ number, review, onClose, onDisable }: Props) {
  const t = useText();
  const { summary, decisions, showdown } = review;
  return (
    <Drawer
      title={t('title', { n: number })}
      side="left"
      className={s.review}
      onClose={onClose}
      actions={
        <Button variant="link" onClick={onDisable}>
          {t('panel.turnOff')}
        </Button>
      }
    >
      <div className={s.rvTop}>
        <span className={s.cards}>
          {review.hole.map((c) => (
            <CardText key={c} card={c} big />
          ))}
        </span>
        <span className={s.sum}>
          {summary.good > 0 && <span className={cx(s.pill, s.good)}>{t('count.good', { n: summary.good })}</span>}
          {summary.close > 0 && <span className={cx(s.pill, s.close)}>{t('count.close', { n: summary.close })}</span>}
          {summary.mistake > 0 && (
            <span className={cx(s.pill, s.mistake)}>{t('count.mistake', { n: summary.mistake })}</span>
          )}
        </span>
      </div>
      <p className={s.note}>
        <b>{t('panel.noteTitle')}</b>, {t('panel.note')}
      </p>
      {decisions.length === 0 && <p className={cx('u-muted', s.pad)}>{t('panel.none')}</p>}
      {decisions.map((d, i) => (
        <DecisionCard key={i} d={d} />
      ))}
      {showdown && <ShowdownCard showdown={showdown} />}
    </Drawer>
  );
}
