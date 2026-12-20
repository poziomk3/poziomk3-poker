import type { ReactNode } from 'react';
import type { User } from '@/shared/api';
import { DealBand } from './DealBand';
import { Faq } from './Faq';
import { Features } from './Features';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { PlaySection } from './PlaySection';
import { TrainerTeaser } from './TrainerTeaser';

/** The landing page: what p3poker is, how to start a game, and what is coming. */
export function Home({ user, yourTables }: { user: User | null; yourTables?: ReactNode }) {
  return (
    <main>
      {yourTables}
      <Hero />
      <PlaySection user={user} />
      <HowItWorks />
      <Features />
      <TrainerTeaser />
      <Faq />
      <DealBand />
    </main>
  );
}
