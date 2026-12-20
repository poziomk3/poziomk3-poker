import type { ToolId } from '../lib/tools';
import { MathTools } from './MathTools';
import { TrainerHub } from './TrainerHub';

/** The trainer section: the hub, or the page of the tool in the URL. */
export function Trainer({ tool }: { tool: ToolId | null }) {
  return tool === 'math' ? <MathTools /> : <TrainerHub />;
}
