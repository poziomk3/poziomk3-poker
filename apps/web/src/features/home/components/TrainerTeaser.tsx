import { LinkButton } from '@/shared/ui';
import { rangeGrid } from '../lib/rangeGrid';
import { useText } from '../messages';
import { Section } from './Section';
import s from './TrainerTeaser.module.css';

const PLANNED = ['ranges', 'sizes', 'maths', 'drills', 'progress', 'import'] as const;

const GRID = rangeGrid();
/** Strong hands glow green and fade to the background as they get weaker. */
const shade = (weakness: number) =>
  `color-mix(in srgb, var(--green) ${Math.round((1 - weakness) ** 1.6 * 100)}%, #101a26)`;

/** What the GTO trainer is and will be. It is partly built, and the page says which part is open. */
export function TrainerTeaser() {
  const t = useText();
  return (
    <Section id="trainer" eyebrow={t('trainer.eyebrow')} title={t('trainer.title')} lead={t('trainer.lead')}>
      <div className={s.wrap}>
        <div className={s.copy}>
          <p className={s.status}>{t('trainer.status')}</p>
          <ul className={s.list}>
            {PLANNED.map((item) => (
              <li key={item}>{t(`trainer.planned.${item}`)}</li>
            ))}
          </ul>
          <LinkButton variant="gold" href="/trainer">
            {t('trainer.open')}
          </LinkButton>
        </div>
        <figure className={s.figure}>
          <div className={s.grid} role="img" aria-label={t('trainer.chart')}>
            {GRID.flat().map((cell) => (
              <span key={cell.hand} className={s.cell} style={{ background: shade(cell.weakness) }} title={cell.hand}>
                {cell.hand.length === 2 ? cell.hand : ''}
              </span>
            ))}
          </div>
          <figcaption>{t('trainer.caption')}</figcaption>
        </figure>
      </div>
    </Section>
  );
}
