import type { HandReview } from '@poker/review';
import { cx } from '@/shared/lib';
import { Button, CardText, Drawer } from '@/shared/ui';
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
  const { summary, decisions, showdown } = review;
  return (
    <Drawer
      title={`Hand #${number} review`}
      side="left"
      className={s.review}
      onClose={onClose}
      actions={
        <Button variant="link" onClick={onDisable}>
          Turn off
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
          {summary.good > 0 && <span className={cx(s.pill, s.good)}>{summary.good} good</span>}
          {summary.close > 0 && <span className={cx(s.pill, s.close)}>{summary.close} close</span>}
          {summary.mistake > 0 && (
            <span className={cx(s.pill, s.mistake)}>
              {summary.mistake} mistake{summary.mistake > 1 ? 's' : ''}
            </span>
          )}
        </span>
      </div>
      <p className={s.note}>
        <b>Math check</b>, not solver output · uses only what you knew in this hand
      </p>
      {decisions.length === 0 && <p className={cx('u-muted', s.pad)}>You made no decisions in this hand.</p>}
      {decisions.map((d, i) => (
        <DecisionCard key={i} d={d} />
      ))}
      {showdown && <ShowdownCard showdown={showdown} />}
    </Drawer>
  );
}
