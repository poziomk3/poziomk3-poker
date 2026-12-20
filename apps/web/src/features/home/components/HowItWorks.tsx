import { useText } from '../messages';
import { Section } from './Section';
import s from './HowItWorks.module.css';

const STEPS = ['signin', 'rules', 'link', 'play'] as const;

export function HowItWorks() {
  const t = useText();
  return (
    <Section id="how-it-works" eyebrow={t('how.eyebrow')} title={t('how.title')}>
      <ol className={s.steps}>
        {STEPS.map((step, i) => (
          <li key={step} className={s.step}>
            <span className={s.num}>{i + 1}</span>
            <h3>{t(`how.${step}.title`)}</h3>
            <p>{t(`how.${step}.text`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
