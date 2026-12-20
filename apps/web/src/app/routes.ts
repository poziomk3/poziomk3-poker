/** The pages of the app and which URL shows which. */
export type Route = { page: 'home' } | { page: 'account' } | { page: 'table'; id: string } | { page: 'not-found' };

const TABLE = /^\/t\/([A-Za-z0-9]{6})\/?$/;

export function matchRoute(path: string): Route {
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (clean === '/') return { page: 'home' };
  if (clean === '/account') return { page: 'account' };
  const table = TABLE.exec(path);
  if (table) return { page: 'table', id: table[1]!.toUpperCase() };
  return { page: 'not-found' };
}

/** Tables fill the screen, so the page chrome (footer) is left off them. */
export const hasFooter = (route: Route): boolean => route.page !== 'table';
