import { type ToolId, isOpenTool } from '@/features/trainer';

/** The pages of the app and which URL shows which. */
export type Route =
  | { page: 'home' }
  | { page: 'account' }
  | { page: 'trainer'; tool: ToolId | null }
  | { page: 'table'; id: string }
  | { page: 'not-found' };

const TRAINER = /^\/trainer(?:\/([a-z]+))?$/;
const TABLE = /^\/t\/([A-Za-z0-9]{6})\/?$/;

export function matchRoute(path: string): Route {
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path;
  if (clean === '/') return { page: 'home' };
  if (clean === '/account') return { page: 'account' };
  const trainer = TRAINER.exec(clean);
  if (trainer) {
    const tool = trainer[1];
    if (tool === undefined) return { page: 'trainer', tool: null };
    if (isOpenTool(tool)) return { page: 'trainer', tool };
    return { page: 'not-found' };
  }
  const table = TABLE.exec(path);
  if (table) return { page: 'table', id: table[1]!.toUpperCase() };
  return { page: 'not-found' };
}

/** Tables fill the screen, so the page chrome (footer) is left off them. */
export const hasFooter = (route: Route): boolean => route.page !== 'table';
