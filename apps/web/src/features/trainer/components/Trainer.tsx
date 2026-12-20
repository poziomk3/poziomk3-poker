import type { ToolId } from '../lib/tools';
import { Drills } from './Drills';
import { EquityCalculator } from './EquityCalculator';
import { MathTools } from './MathTools';
import { PushFoldCharts } from './PushFoldCharts';
import { RangeStudy } from './RangeStudy';
import { TrainerHub } from './TrainerHub';

/** The trainer section: the hub, or the page of the tool in the URL. */
export function Trainer({ tool }: { tool: ToolId | null }) {
  if (tool === 'math') return <MathTools />;
  if (tool === 'equity') return <EquityCalculator />;
  if (tool === 'pushfold') return <PushFoldCharts />;
  if (tool === 'drills') return <Drills />;
  if (tool === 'ranges') return <RangeStudy />;
  return <TrainerHub />;
}
