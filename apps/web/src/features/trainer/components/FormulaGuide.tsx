import { Panel } from '@/shared/ui';
import { useText } from '../messages';
import s from './Math.module.css';

const FORMULAS = ['equity', 'mdf', 'alpha', 'bluffs', 'spr'] as const;

/** Each formula written out, with what it means in a sentence. */
export function FormulaGuide() {
  const t = useText();
  return (
    <Panel aria-labelledby="guide-title">
      <h2 id="guide-title">{t('guide.title')}</h2>
      <p className={s.hint}>{t('guide.legend')}</p>
      <div className={s.guide}>
        {FORMULAS.map((id) => (
          <article className={s.formula} key={id}>
            <h3>{t(`guide.${id}.name`)}</h3>
            <code>{t(`guide.${id}.formula`)}</code>
            <p>{t(`guide.${id}.text`)}</p>
          </article>
        ))}
      </div>
    </Panel>
  );
}
