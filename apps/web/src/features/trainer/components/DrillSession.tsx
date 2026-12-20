import { useHotkey } from '@/shared/hooks';
import { Button, Panel, PlayingCard } from '@/shared/ui';
import { type Settings, useDrill } from '../hooks/useDrill';
import { percent, round2 } from '../lib/format';
import { signed, verdict } from '../lib/pushFold';
import { useText } from '../messages';
import { DrillStats } from './DrillStats';
import s from './Drill.module.css';

/** The hands, one after the other: the spot, the choice buttons, then the verdict and the score. */
export function DrillSession({ solver, settings }: { solver: typeof import('@poker/solver'); settings: Settings }) {
  const t = useText();
  const { spot, answer, stats, choose, next, reset } = useDrill(solver, settings);
  const sb = spot.role === 'sb';

  // Plain keys answer; once answered, the focused "Next" button takes Enter and Space itself.
  useHotkey((key) => {
    if (key === (sb ? 'p' : 'c')) choose('act');
    else if (key === 'f') choose('fold');
  }, !answer);
  useHotkey((key) => key === 'n' && next(), !!answer);

  const g = answer?.grade;
  const mixed = g ? verdict(g.frequency) === 'mixed' : false;
  const act = t(sb ? 'dr.act.sb' : 'dr.act.bb');

  return (
    <div className={s.body}>
      <Panel className={s.spot}>
        <p className={s.situation}>{t(sb ? 'dr.situation.sb' : 'dr.situation.bb', { n: spot.stack })}</p>
        <div className={s.hole} key={spot.cards.join('')} aria-label={t('dr.hand', { hand: spot.hand })}>
          <PlayingCard card={spot.cards[0]} size="lg" anim="deal" />
          <PlayingCard card={spot.cards[1]} size="lg" anim="deal" delay={90} />
        </div>
        <div className={s.choices}>
          <Button variant={sb ? 'raise' : 'call'} disabled={!!answer} onClick={() => choose('act')}>
            {act}
            <kbd>{t(sb ? 'dr.act.sb.key' : 'dr.act.bb.key')}</kbd>
          </Button>
          <Button variant="fold" disabled={!!answer} onClick={() => choose('fold')}>
            {t('dr.fold')}
            <kbd>{t('dr.fold.key')}</kbd>
          </Button>
        </div>

        <div className={s.verdict} aria-live="polite">
          {g && answer && (
            <>
              <h2 className={g.correct ? (mixed ? s.mixed : s.right) : s.wrong}>
                {g.correct ? t(mixed ? 'dr.mixed' : 'dr.right') : t('dr.wrong', { loss: round2(g.loss) })}
              </h2>
              <p>
                {t(sb ? 'dr.solver.sb' : 'dr.solver.bb', { hand: spot.hand, percent: percent(t, g.frequency) })}{' '}
                {mixed && t('dr.mixedNote')}
              </p>
              <ul className={s.evs}>
                <li className={g.best === 'act' ? s.bestEv : undefined}>
                  {t(sb ? 'dr.ev.act.sb' : 'dr.ev.act.bb', { ev: signed(round2(g.evAct)) })}
                </li>
                <li className={g.best === 'fold' ? s.bestEv : undefined}>
                  {t('dr.ev.fold', { ev: signed(round2(g.evFold)) })}
                </li>
              </ul>
              <Button variant="gold" autoFocus onClick={next}>
                {t('dr.next')}
                <kbd>{t('dr.next.key')}</kbd>
              </Button>
            </>
          )}
        </div>
      </Panel>
      <DrillStats stats={stats} onReset={reset} />
    </div>
  );
}
