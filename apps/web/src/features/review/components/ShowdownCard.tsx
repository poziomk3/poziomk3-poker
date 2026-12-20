import type { HandReview } from '@poker/review';
import { cx } from '@/shared/lib';
import { CardText } from '@/shared/ui';
import { EquityBar } from './EquityBar';
import s from './Review.module.css';

/** What the opponents actually held, and how your equity moved street by street. */
export function ShowdownCard({ showdown }: { showdown: NonNullable<HandReview['showdown']> }) {
  return (
    <section className={cx('u-slide-in', s.decision)}>
      <div className={s.row}>
        <span className={s.street}>Showdown</span>
      </div>
      {showdown.opponents.map((o) => (
        <div key={o.name} className={s.opp}>
          <b>{o.name}</b>
          <span className={s.cards}>
            {o.cards.map((c) => (
              <CardText key={c} card={c} />
            ))}
          </span>
          <span className={s.small}>
            {o.handName} · {o.startingHand}, a top {o.topPercent}% hand
          </span>
        </div>
      ))}
      <div className={s.small}>Your equity against what they actually held:</div>
      {showdown.equityByStreet.map((e) => (
        <div key={e.street} className={s.eqrow}>
          <span className={s.street}>{e.street}</span>
          <EquityBar equity={e.equity} required={null} />
        </div>
      ))}
    </section>
  );
}
