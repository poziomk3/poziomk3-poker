import { Hono } from 'hono';
import type { TableSettings } from '@poker/table';
import { tableCode } from '../auth/session';
import type { AppEnv } from '../env';

export const tables = new Hono<AppEnv>();

const CODE = /^[A-Z0-9]{6}$/;
const MAX_ALLOCATION_ATTEMPTS = 5;

tables.post('/tables', async (c) => {
  const session = c.get('session');
  if (session?.kind !== 'google') return c.json({ error: 'Sign in with Google to create a table' }, 401);
  const settings = await c.req.json<TableSettings>().catch(() => null);
  if (!settings) return c.json({ error: 'invalid settings' }, 400);
  for (let attempt = 0; attempt < MAX_ALLOCATION_ATTEMPTS; attempt++) {
    const id = tableCode();
    const stub = c.env.TABLES.get(c.env.TABLES.idFromName(id));
    const res = await stub.fetch(`https://table/init?id=${id}`, {
      method: 'POST',
      body: JSON.stringify({ settings, hostId: session.id, hostName: session.name }),
    });
    if (res.status === 409) continue; // code already taken
    if (!res.ok) return c.json({ error: await res.text() }, res.status === 400 ? 400 : 500);
    return c.json({ id });
  }
  return c.json({ error: 'could not allocate a table code' }, 500);
});

tables.get('/tables/:id', async (c) => {
  const id = c.req.param('id').toUpperCase();
  if (!CODE.test(id)) return c.json({ error: 'invalid table code' }, 400);
  const res = await c.env.TABLES.get(c.env.TABLES.idFromName(id)).fetch('https://table/info');
  return res.ok ? c.json({ exists: true }) : c.json({ error: 'no such table' }, 404);
});

/** Hands the WebSocket to the table's Durable Object with the caller's identity as trusted headers. */
tables.get('/tables/:id/ws', async (c) => {
  const session = c.get('session');
  if (!session) return c.json({ error: 'sign in or continue as guest first' }, 401);
  const id = c.req.param('id').toUpperCase();
  if (!CODE.test(id)) return c.json({ error: 'invalid table code' }, 400);
  const headers = new Headers(c.req.raw.headers);
  headers.set('x-player-id', session.id);
  headers.set('x-player-name', session.name);
  return c.env.TABLES.get(c.env.TABLES.idFromName(id)).fetch(new Request('https://table/ws', { headers }));
});
