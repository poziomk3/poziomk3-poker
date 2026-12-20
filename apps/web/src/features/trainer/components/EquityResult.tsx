import { Panel } from '@/shared/ui';
import type { EquityState } from '../hooks/useEquity';
import { percent } from '../lib/format';
import { type Text, useText } from '../messages';
import s from './Equity.module.css';

/** What the line under the bar says. */
function status(state: EquityState, needInput: boolean, t: Text): { text: string; error?: boolean } {
  if (needInput) return { text: t('result.need') };
  if (state.status === 'impossible') return { text: t('result.impossible'), error: true };
  if (state.status === 'running') return { text: t('result.running') };
  if (state.status === 'done')
    return {
      text: t('result.margin', { n: Math.round(state.result.margin * 1000) / 10, samples: state.result.samples }),
    };
  return { text: t('result.running') };
}

/**
 * The answer: a bar split between the two players, and how exact it is so far. The panel has the same shape whatever
 * the state, so the page below it does not jump while someone is dragging across the range grid.
 */
export function EquityResult({ state, needInput }: { state: EquityState; needInput: boolean }) {
  const t = useText();
  const result = !needInput && (state.status === 'running' || state.status === 'done') ? state.result : null;
  const line = status(state, needInput, t);
  return (
    <Panel className={s.result} aria-live="polite">
      <h2>{t('result.title')}</h2>
      {result ? (
        <div
          className={s.bar}
          role="img"
          aria-label={t('result.bar', { you: percent(t, result.equity), opp: percent(t, 1 - result.equity) })}
        >
          <span className={s.you} style={{ width: `${result.equity * 100}%` }}>
            {t('player.you')} {percent(t, result.equity)}
          </span>
          <span className={s.opp} style={{ width: `${(1 - result.equity) * 100}%` }}>
            {t('player.opponent')} {percent(t, 1 - result.equity)}
          </span>
        </div>
      ) : (
        <div className={s.bar} aria-hidden="true" />
      )}
      <p className={line.error ? 'u-error' : 'u-muted'}>{line.text}</p>
    </Panel>
  );
}
