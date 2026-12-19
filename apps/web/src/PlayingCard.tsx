import type { Card } from '@poker/engine';

const SUIT: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };

interface Props {
  card: Card | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Animation delay in ms, for staggered dealing. */
  delay?: number;
  /** 'deal' flies in from the deck; 'flip' turns over in place. */
  anim?: 'deal' | 'flip' | 'none';
  win?: boolean;
}

export function PlayingCard({ card, size = 'md', delay = 0, anim = 'none', win }: Props) {
  const cls = `card ${size} ${anim !== 'none' ? anim : ''} ${win ? 'win' : ''}`;
  const style = { animationDelay: `${delay}ms` };
  if (!card) return <span className={`${cls} back`} style={style} />;
  const rank = card[0] === 'T' ? '10' : card[0];
  const suit = card[1]!;
  const red = suit === 'h' || suit === 'd';
  return (
    <span className={`${cls} face ${red ? 'red' : ''}`} style={style}>
      <b className="r">{rank}</b>
      <b className="s">{SUIT[suit]}</b>
    </span>
  );
}

/** Inline card for text such as the hand history, e.g. A♠. */
export function CardText({ card }: { card: Card }) {
  const red = card[1] === 'h' || card[1] === 'd';
  return (
    <span className={`tc${red ? ' red' : ''}`}>
      {card[0] === 'T' ? '10' : card[0]}
      {SUIT[card[1]!]}
    </span>
  );
}
