import { Hono } from 'hono';
import { deleteCookie } from 'hono/cookie';
import { startSession } from '../auth/cookies';
import { cleanName } from '../auth/names';
import { type Session, randomId } from '../auth/session';
import type { AppEnv } from '../env';

export const me = new Hono<AppEnv>();

me.get('/me', (c) => c.json({ user: c.get('session') }));

me.post('/guest', async (c) => {
  const body = await c.req.json<{ name?: string }>().catch(() => ({}) as { name?: string });
  const name = cleanName(body.name);
  if (!name) return c.json({ error: 'name required' }, 400);
  const existing = c.get('session');
  if (existing?.kind === 'google') return c.json({ user: existing });
  // Keep the same guest id if one already exists, so seats survive a rename or reload.
  const session: Session = {
    id: existing?.kind === 'guest' ? existing.id : `guest:${randomId()}`,
    name,
    kind: 'guest',
  };
  await startSession(c, session);
  return c.json({ user: session });
});

me.post('/logout', (c) => {
  deleteCookie(c, 'session', { path: '/' });
  return c.json({ ok: true });
});
