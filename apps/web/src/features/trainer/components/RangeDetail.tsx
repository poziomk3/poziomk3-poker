import { Panel } from '@/shared/ui';
import { percent, round2 } from '../lib/format';
import { signed } from '../lib/pushFold';
import type { Scenario, Spot } from '../lib/rangeStudy';
import { useText } from '../messages';
import s from './RangeStudy.module.css';

/** What one hand does in the spot: each action's frequency and what it earns. */
export function RangeDetail({ hand, scenario, spot }: { hand: string | null; scenario: Scenario; spot: Spot }) {
  const t = useText();
  const h = hand ? spot.classes.indexOf(hand) : -1;
  return (
    <Panel className={s.detail} aria-live="polite">
      {hand && h >= 0 ? (
        <>
          <h2>{hand}</h2>
          <ul>
            {scenario.actions.map((a, k) => (
              <li key={a.id}>
                {t('rs.detail.line', {
                  action: t(`rs.action.${a.id}`),
                  percent: percent(t, spot.freq[k]![h]!),
                  ev: signed(round2(spot.ev[k]![h]!)),
                })}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="u-muted">{t('rs.pick')}</p>
      )}
    </Panel>
  );
}
