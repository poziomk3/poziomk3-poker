import { Hono } from 'hono';
import { startSession } from '../auth/cookies';
import { cleanName } from '../auth/names';
import type { Session } from '../auth/session';
import type { AppEnv } from '../env';

/** Local development shortcut: a fake Google login. Only active when DEV_LOGIN=1, which is never set in production. */
export const dev = new Hono<AppEnv>();

dev.get('/dev/login', async (c) => {
  if (c.env.DEV_LOGIN !== '1') return c.notFound();
  const name = cleanName(c.req.query('name')) || 'Dev';
  const session: Session = { id: `google:dev-${name.toLowerCase()}`, name, kind: 'google' };
  await startSession(c, session);
  return c.json({ user: session });
});
