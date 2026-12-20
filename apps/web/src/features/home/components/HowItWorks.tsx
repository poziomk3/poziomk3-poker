import { Section } from './Section';
import s from './HowItWorks.module.css';

const STEPS = [
  { title: 'Sign in with Google', text: 'Only the host needs an account. It takes one click.' },
  { title: 'Set the rules', text: 'Seats, blinds, starting stack, turn timer and whether refills are allowed.' },
  { title: 'Send the link', text: 'Friends open it and sit down as guests. No sign-up, no download.' },
  { title: 'Play, then review', text: 'After each hand you get a private check of your decisions, if you want it.' },
];

export function HowItWorks() {
  return (
    <Section id="how-it-works" eyebrow="How it works" title="From idea to first hand in under a minute.">
      <ol className={s.steps}>
        {STEPS.map((step, i) => (
          <li key={step.title} className={s.step}>
            <span className={s.num}>{i + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
