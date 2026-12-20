import type { HandReview } from '@poker/review';
import { ChevronRight, X } from 'lucide-react';
import { cx } from '@/shared/lib';
import { gradeReview } from '../lib/grade';
import s from './ReviewToast.module.css';

interface Props {
  number: number;
  review: HandReview;
  /** Opens the full review in the side panel. */
  onOpen: () => void;
  onClose: () => void;
}

const STREET = { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River' } as const;

/**
 * A small card that appears when your hand is over: a grade for the hand and its most important decision.
 * It never covers the table's controls; the full review opens only if you click it.
 */
export function ReviewToast({ number, review, onOpen, onClose }: Props) {
  const grade = gradeReview(review);
  const { good, close, mistake } = review.summary;
  const key = grade.key;
  return (
    <section className={cx('u-slide-in', s.toast, s[grade.tone])} role="status" aria-label={`Hand #${number} review`}>
      <button type="button" className={s.dismiss} onClick={onClose} aria-label="Dismiss review">
        <X size={15} aria-hidden="true" />
      </button>
      <button type="button" className={s.open} onClick={onOpen} aria-label="Open the full hand review">
        <span className={s.head}>Hand #{number} review</span>
        <span className={s.grade}>
          <span className={s.score}>{grade.score === null ? '–' : `${grade.score}%`}</span>
          <span className={s.label}>{grade.label}</span>
        </span>
        <span className={s.counts}>
          {good > 0 && <span className={cx(s.pill, s.pillGood)}>{good} good</span>}
          {close > 0 && <span className={cx(s.pill, s.pillClose)}>{close} close</span>}
          {mistake > 0 && (
            <span className={cx(s.pill, s.pillMistake)}>
              {mistake} mistake{mistake > 1 ? 's' : ''}
            </span>
          )}
        </span>
        {key && (
          <span className={s.key}>
            <b>{STREET[key.street]}</b> · {key.headline}
            <span className={s.takeaway}>{key.takeaway}</span>
          </span>
        )}
        <span className={s.more}>
          Details <ChevronRight size={15} aria-hidden="true" />
        </span>
      </button>
    </section>
  );
}
