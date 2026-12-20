import { useContext, useMemo } from 'react';
import { AmountsContext } from './context';
import { type AmountMode, type Format, fromBlinds, toBlinds } from './format';
import { useText } from './messages';

export interface Amounts {
  mode: AmountMode;
  /** An amount of chips as text: "1,200", or "12 BB" in the big-blind view. */
  format: Format;
  /** An amount of chips as the number to put in an input, and back. */
  toInput: (chips: number) => number;
  fromInput: (value: number) => number;
}

/** How to write and read chip amounts at the table you are in, in the unit the player picked. */
export function useAmounts(): Amounts {
  const { mode, bigBlind } = useContext(AmountsContext);
  const t = useText();
  return useMemo(() => {
    const blinds = mode === 'bb';
    return {
      mode,
      format: (chips) => (blinds ? t('amount.bb', { n: toBlinds(chips, bigBlind) }) : t('amount.chips', { n: chips })),
      toInput: (chips) => (blinds ? toBlinds(chips, bigBlind) : chips),
      fromInput: (value) => (blinds ? fromBlinds(value, bigBlind) : Math.max(0, Math.round(value))),
    };
  }, [mode, bigBlind, t]);
}
