import { useText } from '../messages';
import { Section } from './Section';
import s from './Faq.module.css';

const QUESTIONS = ['money', 'account', 'players', 'solver', 'privacy', 'phone'] as const;

export function Faq() {
  const t = useText();
  return (
    <Section id="faq" eyebrow={t('faq.eyebrow')} title={t('faq.title')}>
      <div className={s.list}>
        {QUESTIONS.map((id) => (
          <details key={id} className={s.item}>
            <summary>{t(`faq.${id}.q`)}</summary>
            <p>{t(`faq.${id}.a`)}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
