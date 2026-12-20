import { useMemo, useState } from 'react';
import type { Card } from '@poker/engine';
import { Link } from '@/shared/router';
import { usePlayer } from '../hooks/usePlayer';
import { useEquity } from '../hooks/useEquity';
import { boardIsComplete, ids } from '../lib/cards';
import { useText } from '../messages';
import { BoardInput } from './BoardInput';
import { CardPicker } from './CardPicker';
import { EquityResult } from './EquityResult';
import { PlayerPanel } from './PlayerPanel';
import s from './Equity.module.css';

type Target = 'hero' | 'villain' | 'board';
const LIMITS: Record<Target, number> = { hero: 2, villain: 2, board: 5 };

/** Hand or range against hand or range, with an optional board: how often does each win? */
export function EquityCalculator({ deals = 40000 }: { deals?: number }) {
  const t = useText();
  const hero = usePlayer({ mode: 'hand', cards: ['Ah', 'Kh'], range: 'AKs' });
  const villain = usePlayer({ mode: 'range', cards: [], range: 'TT+, AQs+, AKo' });
  const [board, setBoard] = useState<Card[]>([]);
  const [target, setTarget] = useState<Target | null>(null);

  const cardsOf = (who: Target): Card[] => (who === 'board' ? board : who === 'hero' ? hero.cards : villain.cards);
  const setCardsOf = (who: Target, cards: Card[]) =>
    who === 'board' ? setBoard(cards) : (who === 'hero' ? hero : villain).setCards(cards);

  // Cards that are in play cannot be picked again. A player's cards only count while they are in exact-hand mode.
  const used = new Set<Card>(board);
  for (const p of [hero, villain]) if (p.mode === 'hand') p.cards.forEach((c) => used.add(c));

  const pick = (card: Card) => {
    if (!target) return;
    const next = [...cardsOf(target), card];
    setCardsOf(target, next);
    if (next.length >= LIMITS[target]) setTarget(null);
  };

  const boardIds = useMemo(() => ids(board), [board]);
  const ready = hero.combos.length > 0 && villain.combos.length > 0 && boardIsComplete(board);
  const state = useEquity(hero.combos, villain.combos, boardIds, ready, deals);
  const needInput = hero.combos.length === 0 || villain.combos.length === 0;

  return (
    <main className={s.page}>
      <Link href="/trainer" className={s.back}>
        ← {t('equity.back')}
      </Link>
      <header>
        <h1 className={s.title}>{t('equity.title')}</h1>
        <p className={s.lead}>{t('equity.lead')}</p>
      </header>
      <EquityResult state={state} needInput={needInput} />
      <div className={s.players}>
        <PlayerPanel
          name={t('player.you')}
          player={hero}
          picking={target === 'hero'}
          onPick={() => setTarget('hero')}
        />
        <PlayerPanel
          name={t('player.opponent')}
          player={villain}
          picking={target === 'villain'}
          onPick={() => setTarget('villain')}
        />
      </div>
      <BoardInput board={board} picking={target === 'board'} onPick={() => setTarget('board')} onChange={setBoard} />
      {target && (
        <CardPicker target={t(`picker.target.${target}`)} used={used} onPick={pick} onDone={() => setTarget(null)} />
      )}
    </main>
  );
}
