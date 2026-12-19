import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Context } from 'hono';
import type { TableSettings } from '@poker/table';
import type { Env } from './env';
import { type Session, randomId, sign, tableCode, verify } from './session';

export { TableDO } from './table-do';

type AppEnv = { Bindings: Env; Variables: { session: Session | null } };
const app = new Hono<AppEnv>();

const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;
const cookieOpts = (c: Context<AppEnv>, maxAgeMs: number) => ({
  httpOnly: true,
  secure: new URL(c.req.url).protocol === 'https:',
  sameSite: 'Lax' as const,
  path: '/',
  maxAge: Math.floor(maxAgeMs / 1000),
});

async function startSession(c: Context<AppEnv>, s: Session): Promise<void> {
  setCookie(c, 'session', await sign(s, c.env.SESSION_SECRET, SESSION_TTL), cookieOpts(c, SESSION_TTL));
}

app.use('/api/*', async (c, next) => {
  const s = await verify<Session>(getCookie(c, 'session'), c.env.SESSION_SECRET);
  c.set('session', s);
  await next();
});

const clean = (name: unknown): string => (typeof name === 'string' ? name.trim().slice(0, 20) : '');

app.get('/api/me', (c) => c.json({ user: c.get('session') }));

app.post('/api/guest', async (c) => {
  const body = await c.req.json<{ name?: string }>().catch(() => ({}) as { name?: string });
  const name = clean(body.name);
  if (!name) return c.json({ error: 'name required' }, 400);
  // Keep the same guest id if one already exists, so seats survive a rename/reload.
  const existing = c.get('session');
  const session: Session = { id: existing?.kind === 'guest' ? existing.id : `guest:${randomId()}`, name, kind: 'guest' };
  if (existing?.kind === 'google') return c.json({ user: existing });
  await startSession(c, session);
  return c.json({ user: session });
});

app.post('/api/logout', (c) => {
  deleteCookie(c, 'session', { path: '/' });
  return c.json({ ok: true });
});

// ---- Google login ----------------------------------------------------------

app.get('/api/auth/google', async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) return c.text('Google login is not configured', 501);
  const state = randomId();
  const next = c.req.query('next') ?? '/';
  setCookie(c, 'oauth', await sign({ state, next }, c.env.SESSION_SECRET, 10 * 60 * 1000), cookieOpts(c, 10 * 60 * 1000));
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: `${new URL(c.req.url).origin}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid profile',
    state,
    prompt: 'select_account',
  }).toString();
  return c.redirect(u.toString());
});

app.get('/api/auth/google/callback', async (c) => {
  const saved = await verify<{ state: string; next: string }>(getCookie(c, 'oauth'), c.env.SESSION_SECRET);
  deleteCookie(c, 'oauth', { path: '/' });
  const code = c.req.query('code');
  if (!saved || !code || saved.state !== c.req.query('state')) return c.text('Login failed', 400);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID,
      client_secret: c.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${new URL(c.req.url).origin}/api/auth/google/callback`,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return c.text('Login failed', 400);
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${access_token}` } });
  if (!infoRes.ok) return c.text('Login failed', 400);
  const info = (await infoRes.json()) as { sub: string; name?: string };

  await startSession(c, { id: `google:${info.sub}`, name: clean(info.name) || 'Player', kind: 'google' });
  const next = saved.next.startsWith('/') && !saved.next.startsWith('//') ? saved.next : '/';
  return c.redirect(next);
});

// Local development shortcut; only active when DEV_LOGIN=1 (never set in production).
app.get('/api/dev/login', async (c) => {
  if (c.env.DEV_LOGIN !== '1') return c.notFound();
  const name = clean(c.req.query('name')) || 'Dev';
  const session: Session = { id: `google:dev-${name.toLowerCase()}`, name, kind: 'google' };
  await startSession(c, session);
  return c.json({ user: session });
});

// ---- Tables ------------------------------------------------------------------

app.post('/api/tables', async (c) => {
  const session = c.get('session');
  if (session?.kind !== 'google') return c.json({ error: 'Sign in with Google to create a table' }, 401);
  const settings = await c.req.json<TableSettings>().catch(() => null);
  if (!settings) return c.json({ error: 'invalid settings' }, 400);
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = tableCode();
    const stub = c.env.TABLES.get(c.env.TABLES.idFromName(id));
    const res = await stub.fetch(`https://table/init?id=${id}`, {
      method: 'POST',
      body: JSON.stringify({ settings, hostId: session.id, hostName: session.name }),
    });
    if (res.status === 409) continue;
    if (!res.ok) return c.json({ error: await res.text() }, res.status === 400 ? 400 : 500);
    return c.json({ id });
  }
  return c.json({ error: 'could not allocate a table code' }, 500);
});

app.get('/api/tables/:id', async (c) => {
  const id = c.req.param('id').toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(id)) return c.json({ error: 'invalid table code' }, 400);
  const res = await c.env.TABLES.get(c.env.TABLES.idFromName(id)).fetch('https://table/info');
  return res.ok ? c.json({ exists: true }) : c.json({ error: 'no such table' }, 404);
});

app.get('/api/tables/:id/ws', async (c) => {
  const session = c.get('session');
  if (!session) return c.json({ error: 'sign in or continue as guest first' }, 401);
  const id = c.req.param('id').toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(id)) return c.json({ error: 'invalid table code' }, 400);
  const stub = c.env.TABLES.get(c.env.TABLES.idFromName(id));
  const headers = new Headers(c.req.raw.headers);
  headers.set('x-player-id', session.id);
  headers.set('x-player-name', session.name);
  return stub.fetch(new Request('https://table/ws', { headers }));
});

app.all('/api/*', (c) => c.json({ error: 'not found' }, 404));

export default app;
