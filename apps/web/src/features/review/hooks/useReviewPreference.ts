import { useCallback, useState } from 'react';

const KEY = 'poker.review';

/** Whether the post-hand review is switched on, remembered in this browser. On by default. */
export function useReviewPreference(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== 'off');
  const set = useCallback((value: boolean) => {
    localStorage.setItem(KEY, value ? 'on' : 'off');
    setOn(value);
  }, []);
  return [on, set];
}
