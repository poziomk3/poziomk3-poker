import { Button, Panel } from '@/shared/ui';
import { useCopy } from '@/shared/hooks';
import { percent } from '../lib/format';
import { type Scenario, type Spot, alwaysRange, mixedHands, shareOf } from '../lib/rangeStudy';
import { useText } from '../messages';
import s from './RangeStudy.module.css';

/** One action's range as text: the share of hands, the hands that always take it, and those that sometimes do. */
function ActionRange({ scenario, spot, k }: { scenario: Scenario; spot: Spot; k: number }) {
  const t = useText();
  const { copy, copied } = useCopy();
  const action = t(`rs.action.${scenario.actions[k]!.id}`);
  const always = alwaysRange(spot, k);
  const mixed = mixedHands(spot, k);
  return (
    <section className={s.range}>
      <h3>{t('rs.panel.share', { action, percent: percent(t, shareOf(spot, k)) })}</h3>
      <dl>
        <dt>{t('rs.panel.always')}</dt>
        <dd className={s.text}>{always || t('rs.panel.none')}</dd>
        {mixed.length > 0 && (
          <>
            <dt>{t('rs.panel.mixed')}</dt>
            <dd className={s.text}>
              {mixed.map((m) => t('rs.panel.mixedHand', { hand: m.hand, percent: percent(t, m.share) })).join(', ')}
            </dd>
          </>
        )}
      </dl>
      {always && (
        <Button variant="link" aria-label={t('rs.copyLabel', { action })} onClick={() => copy(always)}>
          {copied ? t('rs.copied') : t('rs.copy')}
        </Button>
      )}
    </section>
  );
}

/** The ranges as text, for every action but folding (which is simply everything else). */
export function RangePanel({ scenario, spot }: { scenario: Scenario; spot: Spot }) {
  const t = useText();
  return (
    <Panel className={s.panel}>
      <h2>{t('rs.panel.title')}</h2>
      {scenario.actions.map(
        (a, k) => a.kind !== 'fold' && <ActionRange key={a.id} scenario={scenario} spot={spot} k={k} />,
      )}
    </Panel>
  );
}
