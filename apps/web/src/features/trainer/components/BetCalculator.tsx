import { useState } from 'react';
import { Panel } from '@/shared/ui';
import { betMath, parseAmount, spr } from '../lib/formulas';
import { type Text, useText } from '../messages';
import { SizeTable } from './SizeTable';
import s from './Math.module.css';

/** A share from 0 to 1 as a percentage with at most one decimal. */
export const percent = (t: Text, share: number) => t('fmt.percent', { n: Math.round(share * 1000) / 10 });

const round2 = (n: number) => Math.round(n * 100) / 100;

type StatId = 'equity' | 'odds' | 'mdf' | 'alpha' | 'bluffs' | 'spr';
interface Stat {
  id: StatId;
  value: string;
}

/** Type a pot and a bet; see what a call needs and how often a bluff has to work. */
export function BetCalculator() {
  const t = useText();
  const [pot, setPot] = useState('100');
  const [bet, setBet] = useState('66');
  const [stack, setStack] = useState('');
  const potN = parseAmount(pot);
  const math = potN === null ? null : betMath(potN, parseAmount(bet) ?? 0);
  const stackN = parseAmount(stack);
  const ratio = potN !== null && stackN !== null ? spr(stackN, potN) : null;

  const stats: Stat[] = math
    ? [
        { id: 'equity', value: percent(t, math.requiredEquity) },
        { id: 'odds', value: t('fmt.odds', { n: round2(math.odds) }) },
        { id: 'mdf', value: percent(t, math.mdf) },
        { id: 'alpha', value: percent(t, math.alpha) },
        { id: 'bluffs', value: percent(t, math.bluffShare) },
        ...(ratio === null ? [] : [{ id: 'spr' as const, value: t('fmt.number', { n: round2(ratio) }) }]),
      ]
    : [];

  return (
    <Panel aria-labelledby="calc-title">
      <h2 id="calc-title">{t('calc.title')}</h2>
      <div className={s.inputs}>
        <label className={s.field}>
          {t('calc.pot')}
          <input inputMode="decimal" value={pot} onChange={(e) => setPot(e.target.value)} />
        </label>
        <label className={s.field}>
          {t('calc.bet')}
          <input inputMode="decimal" value={bet} onChange={(e) => setBet(e.target.value)} />
        </label>
        <label className={s.field}>
          {t('calc.stack')}
          <input inputMode="decimal" value={stack} onChange={(e) => setStack(e.target.value)} />
        </label>
      </div>
      <p className={s.hint}>{t('calc.hint')}</p>

      {math ? (
        <>
          <p className={s.size}>{t('calc.size', { n: percent(t, math.betPct) })}</p>
          <dl className={s.stats}>
            {stats.map((stat) => (
              <div className={s.stat} key={stat.id}>
                <dt>{t(`stat.${stat.id}`)}</dt>
                <dd>
                  <span className={s.value}>{stat.value}</span>
                  <span className={s.note}>{t(`stat.${stat.id}.hint`)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className={s.empty}>{t('calc.empty')}</p>
      )}
      {potN !== null && potN > 0 && <SizeTable pot={potN} bet={parseAmount(bet)} />}
    </Panel>
  );
}
