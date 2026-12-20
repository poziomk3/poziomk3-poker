import { ClipboardCheck, Coins, Crown, Sparkles, UserRound, Users } from 'lucide-react';
import { useText } from '../messages';
import { Section } from './Section';
import s from './Features.module.css';

const FEATURES = [
  { id: 'tables', icon: Users },
  { id: 'guests', icon: UserRound },
  { id: 'feel', icon: Sparkles },
  { id: 'review', icon: ClipboardCheck },
  { id: 'host', icon: Crown },
  { id: 'money', icon: Coins },
] as const;

export function Features() {
  const t = useText();
  return (
    <Section id="features" eyebrow={t('features.eyebrow')} title={t('features.title')}>
      <div className={s.grid}>
        {FEATURES.map(({ id, icon: Icon }) => (
          <article key={id} className={s.card}>
            <span className={s.icon}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{t(`features.${id}.title`)}</h3>
            <p>{t(`features.${id}.text`)}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}
