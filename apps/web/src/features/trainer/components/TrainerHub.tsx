import { Calculator, FileUp, Grid3x3, Percent, Target, Zap } from 'lucide-react';
import { TOOLS, type ToolId } from '../lib/tools';
import { useText } from '../messages';
import { ToolCard } from './ToolCard';
import s from './Hub.module.css';

const ICONS = {
  math: Calculator,
  equity: Percent,
  pushfold: Zap,
  ranges: Grid3x3,
  drills: Target,
  import: FileUp,
} as const;

/** The trainer's front page: every tool, with the unfinished ones marked. */
export function TrainerHub() {
  const t = useText();
  return (
    <main className={s.page}>
      <h1 className={s.title}>{t('hub.title')}</h1>
      <p className={s.lead}>{t('hub.lead')}</p>
      <div className={s.grid}>
        {TOOLS.map((tool) => (
          <ToolCard key={tool.id} id={tool.id as ToolId} icon={ICONS[tool.id]} open={tool.state === 'open'} />
        ))}
      </div>
    </main>
  );
}
