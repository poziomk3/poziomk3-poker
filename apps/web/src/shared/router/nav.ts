import { useEffect, useState } from 'react';

/** Tiny history-based router: `/` is home, `/t/ABC123` is a table. See `app/routes.ts` for the pages. */
export function navigate(path: string): void {
  history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export interface Where {
  path: string;
  hash: string;
}

const here = (): Where => ({ path: location.pathname, hash: location.hash });

/** The current path and #hash. A new object on every navigation, even to the same page, so effects can re-run. */
export function useLocation(): Where {
  const [where, setWhere] = useState(here);
  useEffect(() => {
    const on = () => setWhere(here());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return where;
}

export const usePath = (): string => useLocation().path;
