import { useCallback, useState } from 'react';
import { type AmountMode, parseMode } from './format';

const KEY = 'poker.amounts';

/** Whether amounts show as chips or big blinds, remembered in this browser. Chips by default. */
export function useAmountMode(): [AmountMode, (mode: AmountMode) => void] {
  const [mode, setMode] = useState<AmountMode>(() => parseMode(localStorage.getItem(KEY)));
  const set = useCallback((value: AmountMode) => {
    localStorage.setItem(KEY, value);
    setMode(value);
  }, []);
  return [mode, set];
}
