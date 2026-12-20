import type { ReactNode } from 'react';
import { AmountsContext } from './context';
import type { AmountMode } from './format';

interface Props {
  mode: AmountMode;
  bigBlind: number;
  children: ReactNode;
}

/** Tells everything below how to write chip amounts at this table. */
export function AmountsProvider({ mode, bigBlind, children }: Props) {
  return <AmountsContext.Provider value={{ mode, bigBlind }}>{children}</AmountsContext.Provider>;
}
