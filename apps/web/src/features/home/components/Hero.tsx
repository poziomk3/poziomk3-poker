import { ArrowDown } from 'lucide-react';
import { Link } from '@/shared/router';
import { LinkButton, PlayingCard } from '@/shared/ui';
import { useText } from '../messages';
import { ChipArt } from './ChipArt';
import { Layer, Scene } from './Scene';
import s from './Hero.module.css';

/** The first screen: what p3poker is, and the two ways in. */
export function Hero() {
  const t = useText();
  return (
    <Scene className={s.stage}>
      <Layer speed={-0.2} style={{ left: '7%', top: '12%' }}>
        <ChipArt color="#c0392b" size={92} className={s.chip} />
      </Layer>
      <Layer speed={0.14} style={{ left: '17%', top: '64%' }} className={s.wide}>
        <ChipArt color="#2c6fbb" size={54} className={s.chip} />
      </Layer>
      <Layer speed={0.24} style={{ right: '8%', top: '16%' }}>
        <ChipArt color="#1f8a5b" size={72} className={s.chip} />
      </Layer>
      <Layer speed={-0.1} style={{ right: '19%', top: '70%' }} className={s.wide}>
        <ChipArt color="#e0a82e" size={46} className={s.chip} />
      </Layer>
      <Layer speed={0.32} style={{ right: '3%', top: '42%' }} className={s.wide}>
        <span className={s.tilt}>
          <PlayingCard card="Qd" size="md" />
        </span>
      </Layer>
      <Layer speed={-0.28} style={{ left: '3%', top: '40%' }} className={s.wide}>
        <span className={s.tiltBack}>
          <PlayingCard card="Jc" size="md" />
        </span>
      </Layer>
      <div className={s.hero}>
        <div className={s.cards} aria-hidden="true">
          <span className={s.card}>
            <PlayingCard card="As" size="lg" />
          </span>
          <span className={s.card}>
            <PlayingCard card="Kh" size="lg" />
          </span>
        </div>
        <p className={s.badge}>{t('hero.badge')}</p>
        <h1>{t('hero.title')}</h1>
        <p className={s.lead}>{t('hero.lead')}</p>
        <div className={s.actions}>
          <LinkButton variant="gold" href="/#play">
            {t('hero.start')}
          </LinkButton>
          <Link href="/#trainer" className={s.secondary}>
            {t('hero.trainer')}
          </Link>
        </div>
        <Link href="/#how-it-works" className={s.down} aria-label={t('hero.scroll')}>
          <ArrowDown aria-hidden="true" />
        </Link>
      </div>
    </Scene>
  );
}
