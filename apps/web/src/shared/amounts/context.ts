import { createContext } from 'react';
import type { AmountMode } from './format';

export interface AmountsConfig {
  mode: AmountMode;
  /** The table's big blind in chips, the unit of the big-blind view. */
  bigBlind: number;
}

/** Without a provider amounts are plain chips, so a component works the same on its own. */
export const AmountsContext = createContext<AmountsConfig>({ mode: 'chips', bigBlind: 1 });
