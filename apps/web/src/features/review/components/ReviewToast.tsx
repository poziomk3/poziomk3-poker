import type { HandReview } from '@poker/review';
import { ChevronRight, X } from 'lucide-react';
import { cx } from '@/shared/lib';
import { gradeReview } from '../lib/grade';
import { useText } from '../messages';
import s from './ReviewToast.module.css';

interface Props {
  number: number;
  review: HandReview;
  /** Opens the full review in the side panel. */
  onOpen: () => void;
  onClose: () => void;
}

/**
 * A small card that appears when your hand is over: a grade for the hand and its most important decision.
 * It never covers the table's controls; the full review opens only if you click it.
 */
export function ReviewToast({ number, review, onOpen, onClose }: Props) {
  const t = useText();
  const grade = gradeReview(review);
  const { good, close, mistake } = review.summary;
  const key = grade.key;
  return (
    <section className={cx('u-slide-in', s.toast, s[grade.tone])} role="status" aria-label={t('title', { n: number })}>
      <button type="button" className={s.dismiss} onClick={onClose} aria-label={t('toast.dismiss')}>
        <X size={15} aria-hidden="true" />
      </button>
      <button type="button" className={s.open} onClick={onOpen} aria-label={t('toast.open')}>
        <span className={s.head}>{t('title', { n: number })}</span>
        <span className={s.grade}>
          <span className={s.score}>{grade.score === null ? '–' : `${grade.score}%`}</span>
          <span className={s.label}>{t(`grade.${grade.id}`)}</span>
        </span>
        <span className={s.counts}>
          {good > 0 && <span className={cx(s.pill, s.pillGood)}>{t('count.good', { n: good })}</span>}
          {close > 0 && <span className={cx(s.pill, s.pillClose)}>{t('count.close', { n: close })}</span>}
          {mistake > 0 && <span className={cx(s.pill, s.pillMistake)}>{t('count.mistake', { n: mistake })}</span>}
        </span>
        {key && (
          <span className={s.key}>
            <b>{t(`street.${key.street}`)}</b> · {key.headline}
            <span className={s.takeaway}>{key.takeaway}</span>
          </span>
        )}
        <span className={s.more}>
          {t('toast.details')} <ChevronRight size={15} aria-hidden="true" />
        </span>
      </button>
    </section>
  );
}
