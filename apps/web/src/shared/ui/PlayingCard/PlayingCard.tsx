import type { Card } from '@poker/engine';
import { cx } from '@/shared/lib';
import s from './PlayingCard.module.css';

const SUIT: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };

interface Props {
  /** A card to show face up, or null for a card back. */
  card: Card | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Animation delay in ms, for staggered dealing. */
  delay?: number;
  /** 'deal' flies in from the deck; 'flip' turns over in place. */
  anim?: 'deal' | 'flip' | 'none';
  win?: boolean;
  /** Space kept for a board card that is not out yet. It is invisible, so the cards already out do not shift. */
  empty?: boolean;
}

export function PlayingCard({ card, size = 'md', delay = 0, anim = 'none', win, empty }: Props) {
  const base = cx(s.card, s[size], anim !== 'none' && s[anim], win && s.win);
  const style = { animationDelay: `${delay}ms` };
  if (empty) return <span className={cx(s.card, s[size], s.empty)} />;
  if (!card) return <span className={cx(base, s.back)} style={style} />;
  const suit = card[1]!;
  const red = suit === 'h' || suit === 'd';
  return (
    <span className={cx(base, s.face, red && s.red)} style={style}>
      <b className={s.index}>
        <i className={s.r}>{rankLabel(card)}</i>
        <i className={s.s}>{SUIT[suit]}</i>
      </b>
      <b className={s.pip}>{SUIT[suit]}</b>
    </span>
  );
}

const rankLabel = (card: Card) => (card[0] === 'T' ? '10' : card[0]);

/** Inline card for text such as the hand history, e.g. A♠. */
export function CardText({ card, big }: { card: Card; big?: boolean }) {
  const red = card[1] === 'h' || card[1] === 'd';
  return (
    <span className={cx(s.tc, red && s.red, big && s.big)}>
      {rankLabel(card)}
      {SUIT[card[1]!]}
    </span>
  );
}
