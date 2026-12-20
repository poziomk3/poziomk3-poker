import { Section } from './Section';
import s from './Faq.module.css';

const QUESTIONS = [
  {
    q: 'Is this real money?',
    a: 'No. Everyone gets play chips from the host. There are no deposits, no prizes and no cashing out.',
  },
  {
    q: 'Do my friends need an account?',
    a: 'No. They open your link, type a name and sit down. Only the person who creates the table signs in with Google.',
  },
  {
    q: 'How many people can play?',
    a: "Two to nine at one table, No-Limit Hold'em, with the blinds, stack and turn timer you choose.",
  },
  {
    q: 'Is the hand review a solver?',
    a: 'Not yet. It is a "math check": it estimates your equity against what the opponents showed and compares it with the pot odds. A solver-based preflop check is planned.',
  },
  {
    q: 'Can other players see my review?',
    a: 'No. It is private, built only from what you could see during the hand, and you can turn it off.',
  },
  {
    q: 'Does it work on a phone?',
    a: 'Yes, in the browser. Nothing to install.',
  },
];

export function Faq() {
  return (
    <Section id="faq" eyebrow="Questions" title="Quick answers.">
      <div className={s.list}>
        {QUESTIONS.map(({ q, a }) => (
          <details key={q} className={s.item}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
