import { Link } from '@/shared/router';
import { useText } from '../messages';
import { BetCalculator } from './BetCalculator';
import { FormulaGuide } from './FormulaGuide';
import s from './Math.module.css';

/** The bet-sizing maths page: a live calculator and the formulas behind it. */
export function MathTools() {
  const t = useText();
  return (
    <main className={s.page}>
      <Link href="/trainer" className={s.back}>
        ← {t('math.back')}
      </Link>
      <header>
        <h1 className={s.title}>{t('math.title')}</h1>
        <p className={s.lead}>{t('math.lead')}</p>
      </header>
      <BetCalculator />
      <FormulaGuide />
    </main>
  );
}
