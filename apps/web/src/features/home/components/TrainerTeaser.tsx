import { Section } from './Section';
import { rangeGrid } from '../lib/rangeGrid';
import s from './TrainerTeaser.module.css';

const PLANNED = [
  'Preflop ranges by position and stack depth',
  'Bet sizes, and why the solver picks them',
  'Pot odds, equity and the other formulas, explained',
  'Scenario drills with instant feedback',
  'Progress tracking across sessions',
  'Importing hand histories from other sites',
];

const GRID = rangeGrid();
/** Strong hands glow green and fade to the background as they get weaker. */
const shade = (weakness: number) =>
  `color-mix(in srgb, var(--green) ${Math.round((1 - weakness) ** 1.6 * 100)}%, #101a26)`;

/** What the GTO trainer will be. It is not built yet, and the page says so. */
export function TrainerTeaser() {
  return (
    <Section
      id="trainer"
      eyebrow="Coming soon"
      title="A GTO trainer, built into the same place."
      lead="The tables came first. The trainer is next on the list: study ranges, practise decisions and see how your play compares to game-theory-optimal strategy."
    >
      <div className={s.wrap}>
        <div className={s.copy}>
          <p className={s.status}>In the works, not available yet</p>
          <ul className={s.list}>
            {PLANNED.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <figure className={s.figure}>
          <div className={s.grid} role="img" aria-label="Illustration of a chart of starting hands, strongest in green">
            {GRID.flat().map((cell) => (
              <span key={cell.hand} className={s.cell} style={{ background: shade(cell.weakness) }} title={cell.hand}>
                {cell.hand.length === 2 ? cell.hand : ''}
              </span>
            ))}
          </div>
          <figcaption>
            Illustration: starting hands ordered by raw strength. Real ranges by position are what the trainer will
            teach.
          </figcaption>
        </figure>
      </div>
    </Section>
  );
}
