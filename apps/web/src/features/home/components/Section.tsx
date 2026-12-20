import type { ReactNode } from 'react';
import { cx } from '@/shared/lib';
import { useReveal } from '../hooks/useReveal';
import s from './Section.module.css';

interface Props {
  /** The anchor other pages link to, such as `/#faq`. */
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  children: ReactNode;
}

/** A block of the landing page with a heading, which fades in as it scrolls into view. */
export function Section({ id, eyebrow, title, lead, children }: Props) {
  const { ref, shown } = useReveal<HTMLElement>();
  return (
    <section id={id} ref={ref} className={cx(s.section, shown && s.shown)} aria-labelledby={`${id}-title`}>
      <p className={s.eyebrow}>{eyebrow}</p>
      <h2 id={`${id}-title`} className={s.title}>
        {title}
      </h2>
      {lead && <p className={s.lead}>{lead}</p>}
      {children}
    </section>
  );
}
