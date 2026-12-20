import type { ToolId } from '../lib/tools';
import { EquityCalculator } from './EquityCalculator';
import { MathTools } from './MathTools';
import { PushFoldCharts } from './PushFoldCharts';
import { TrainerHub } from './TrainerHub';

/** The trainer section: the hub, or the page of the tool in the URL. */
export function Trainer({ tool }: { tool: ToolId | null }) {
  if (tool === 'math') return <MathTools />;
  if (tool === 'equity') return <EquityCalculator />;
  if (tool === 'pushfold') return <PushFoldCharts />;
  return <TrainerHub />;
}
