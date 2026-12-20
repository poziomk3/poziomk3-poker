import { Panel } from '@/shared/ui';
import { percent, round2 } from '../lib/format';
import { signed, verdict } from '../lib/pushFold';
import { useText } from '../messages';
import s from './PushFold.module.css';

interface Props {
  hand: string | null;
  role: 'sb' | 'bb';
  frequency: number;
  /** What the hand earns when it pushes (small blind) or calls (big blind), in big blinds. */
  ev: number;
}

/** The numbers behind one hand of the chart: how often it is played, what it earns, and why. */
export function HandDetail({ hand, role, frequency, ev }: Props) {
  const t = useText();
  if (!hand)
    return (
      <Panel className={s.detail}>
        <p className="u-muted">{t('pf.pick')}</p>
      </Panel>
    );
  const sb = role === 'sb';
  return (
    <Panel className={s.detail} aria-live="polite">
      <h2>{t(sb ? 'pf.detail.sb' : 'pf.detail.bb', { hand, percent: percent(t, frequency) })}</h2>
      <p>{t(sb ? 'pf.ev.push' : 'pf.ev.call', { ev: signed(round2(ev)) })}</p>
      <p>{t(sb ? 'pf.ev.pushFold' : 'pf.ev.callFold')}</p>
      <p className={s.verdict}>{t(`pf.verdict.${role}.${verdict(frequency)}`)}</p>
    </Panel>
  );
}
