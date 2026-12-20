import { useState } from 'react';
import type { DecisionReview } from '@poker/review';
import { useAmounts } from '@/shared/amounts';
import { cx } from '@/shared/lib';
import { Button, CardText } from '@/shared/ui';
import { actionText } from '../lib/format';
import { useText } from '../messages';
import { EquityBar } from './EquityBar';
import s from './Review.module.css';

function HowEstimated({ d }: { d: DecisionReview }) {
  const t = useText();
  return (
    <div className={s.how}>
      {d.assumptions.length > 0 && (
        <>
          <h6>{t('how.ranges')}</h6>
          <ul>
            {d.assumptions.map((a) => (
              <li key={a.name}>{a.text}</li>
            ))}
          </ul>
        </>
      )}
      {d.notes.length > 0 && (
        <>
          <h6>{t('how.notes')}</h6>
          <ul>
            {d.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** One decision of yours, rated, with the numbers behind the rating. */
export function DecisionCard({ d }: { d: DecisionReview }) {
  const t = useText();
  const { format } = useAmounts();
  const [open, setOpen] = useState(false);
  return (
    <section className={cx('u-slide-in', s.decision, s[d.verdict])}>
      <div className={s.row}>
        <span className={s.street}>{t(`street.${d.street}`)}</span>
        <span className={s.pos}>{d.position}</span>
        <span className={cx(s.pill, s[d.verdict])}>{t(`verdict.${d.verdict}`)}</span>
      </div>
      <div className={s.whatrow}>
        <span className={s.act}>{actionText(d, t, format)}</span>
        {d.board.length > 0 && (
          <span className={s.cards}>
            {d.board.map((c) => (
              <CardText key={c} card={c} />
            ))}
          </span>
        )}
      </div>
      <h5>{d.headline}</h5>
      {d.equity !== null && <EquityBar equity={d.equity} required={d.requiredEquity} />}
      {d.stats.length > 0 && (
        <dl className={s.stats}>
          {d.stats.map((st) => (
            <div key={st.label} className={cx(s.stat, st.tone && s[st.tone])}>
              <dt>{st.label}</dt>
              <dd>{st.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className={s.takeaway}>{d.takeaway}</p>
      <Button variant="link" onClick={() => setOpen(!open)}>
        {open ? t('how.hide') : t('how.show')}
      </Button>
      {open && <HowEstimated d={d} />}
    </section>
  );
}
