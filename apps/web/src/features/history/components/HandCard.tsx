import type { HandRecordView, HistoryAction } from '@poker/table';
import { useAmounts } from '@/shared/amounts';
import { cx } from '@/shared/lib';
import { Avatar, PlayingCard } from '@/shared/ui';
import { actionKind, actionText, boardForStreet } from '../lib/format';
import { useText } from '../messages';
import s from './History.module.css';

const STREETS = ['preflop', 'flop', 'turn', 'river'] as const;

function Act({ a, facing }: { a: HistoryAction; facing: number }) {
  const t = useText();
  const { format } = useAmounts();
  const kind = actionKind(a, facing);
  const allIn = a.allIn && kind !== 'fold';
  return (
    <li className={cx(s.act, s[kind], allIn && s.allin)}>
      <b>{a.player}</b> {actionText(a, kind, t, format)}
      {allIn && <em>{t('allIn')}</em>}
    </li>
  );
}

function Players({ hand }: { hand: HandRecordView }) {
  const t = useText();
  const { format } = useAmounts();
  const winners = new Set(hand.results.map((r) => r.player));
  return (
    <ul className={s.hplayers}>
      {hand.players.map((p) => (
        <li key={p.name} className={cx(p.you && s.you, winners.has(p.name) && s.won)}>
          <Avatar name={p.name} size="xs" />
          <span className={s.nm}>
            {p.name}
            {p.you && <small> {t('you')}</small>}
          </span>
          <span className={s.hcards}>
            {p.cards?.map((c, i) => (
              <PlayingCard key={i} card={c} size="xs" />
            ))}
          </span>
          <span className={s.stk}>{format(p.stack)}</span>
        </li>
      ))}
    </ul>
  );
}

function Timeline({ hand }: { hand: HandRecordView }) {
  const t = useText();
  return (
    <div>
      <div className={s.blindrow}>
        {hand.blindsPosted.map((b) => (
          <span key={b.player + b.kind}>
            {b.player} <small>{b.kind === 'small' ? t('blind.small') : t('blind.big')}</small> {b.amount}
          </span>
        ))}
      </div>
      {STREETS.map((street) => {
        const acts = hand.actions.filter((a) => a.street === street);
        const cards = boardForStreet(hand.board, street);
        if (acts.length === 0 && cards.length === 0) return null;
        let facing = street === 'preflop' ? hand.blinds.big : 0; // preflop the big blind is already a bet
        return (
          <div className={s.st} key={street}>
            <div className={s.sthead}>
              <span>{t(`street.${street}`)}</span>
              {cards.length > 0 && (
                <span className={s.stcards}>
                  {cards.map((c) => (
                    <PlayingCard key={c} card={c} size="xs" />
                  ))}
                </span>
              )}
            </div>
            <ul>
              {acts.map((a, i) => {
                const el = <Act key={i} a={a} facing={facing} />;
                if (a.action === 'raise') facing = a.to;
                return el;
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** One finished hand: a summary line that expands to board, players and the betting by street. */
export function HandCard({ hand: h, open }: { hand: HandRecordView; open: boolean }) {
  const { format } = useAmounts();
  return (
    <details className={s.hcard} open={open}>
      <summary>
        <span className={s.num}>#{h.number}</span>
        <span className={s.win}>
          {h.results.map((r) => (
            <span key={r.player}>
              <span className={s.trophy}>★</span> <b>{r.player}</b> +{format(r.amount)}
              {r.handName && <small>{r.handName}</small>}
            </span>
          ))}
        </span>
        <span className={s.bl}>
          {h.blinds.small}/{h.blinds.big}
        </span>
      </summary>
      <div className={cx('u-slide-in', s.hbody)}>
        {h.board.length > 0 && (
          <div className={s.hboard}>
            {h.board.map((c) => (
              <PlayingCard key={c} card={c} size="xs" />
            ))}
          </div>
        )}
        <Players hand={h} />
        <Timeline hand={h} />
      </div>
    </details>
  );
}
