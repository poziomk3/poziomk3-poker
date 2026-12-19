import type { Card } from '@poker/engine';

const SUIT: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };

export function PlayingCard({ card, small }: { card: Card | null; small?: boolean }) {
  const cls = `card${small ? ' small' : ''}`;
  if (!card) return <span className={`${cls} back`} />;
  const rank = card[0] === 'T' ? '10' : card[0];
  const suit = card[1]!;
  return (
    <span className={`${cls} ${suit === 'h' || suit === 'd' ? 'red' : ''}`}>
      {rank}
      {SUIT[suit]}
    </span>
  );
}
