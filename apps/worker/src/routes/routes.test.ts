import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { SECRET, type TableCall, cookiesFrom, fakeTables, makeEnv } from '../test/helpers';
import { sign } from '../auth/session';

const app = createApp();
const SETTINGS = {
  maxSeats: 6,
  startingStack: 1000,
  blinds: { small: 10, big: 20 },
  turnSeconds: 30,
  rebuys: { mode: 'off' },
};
const BASE = 'https://p3.example';

const call = (path: string, init: RequestInit = {}, env = makeEnv()) => app.request(BASE + path, init, env);
const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
const withCookie = (cookie: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...(init.headers as object), cookie },
});

async function guestCookie(name = 'Zed', env = makeEnv()) {
  const res = await call('/api/guest', json({ name }), env);
  return { cookie: cookiesFrom(res), res };
}
const googleCookie = async (env = makeEnv(), name = 'Alice') =>
  cookiesFrom(await call(`/api/dev/login?name=${name}`, {}, { ...env, DEV_LOGIN: '1' }));

afterEach(() => vi.unstubAllGlobals());

describe('sessions', () => {
  it('has nobody signed in at first', async () => {
    const res = await call('/api/me');
    expect(await res.json()).toEqual({ user: null });
  });

  it('signs in a guest by nickname and remembers them', async () => {
    const { cookie, res } = await guestCookie('Zed');
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toMatch(/HttpOnly/i);
    const me = (await (await call('/api/me', withCookie(cookie))).json()) as { user: { name: string; kind: string } };
    expect(me.user).toMatchObject({ name: 'Zed', kind: 'guest' });
  });

  it('requires a nickname and trims long ones', async () => {
    expect((await call('/api/guest', json({ name: '   ' }))).status).toBe(400);
    expect((await call('/api/guest', json({}))).status).toBe(400);
    expect((await call('/api/guest', { method: 'POST', body: 'not json' })).status).toBe(400);
    const { cookie } = await guestCookie('x'.repeat(60));
    const me = (await (await call('/api/me', withCookie(cookie))).json()) as { user: { name: string } };
    expect(me.user.name).toHaveLength(20);
  });

  it('keeps a guest id across a rename, so their seat survives', async () => {
    const first = await guestCookie('Zed');
    const idOf = async (cookie: string) =>
      ((await (await call('/api/me', withCookie(cookie))).json()) as { user: { id: string } }).user.id;
    const renamed = cookiesFrom(await call('/api/guest', withCookie(first.cookie, json({ name: 'Zedd' }))));
    expect(await idOf(renamed)).toBe(await idOf(first.cookie));
  });

  it('does not let a guest nickname replace a Google login', async () => {
    const cookie = await googleCookie();
    const res = await call('/api/guest', withCookie(cookie, json({ name: 'Mallory' })));
    expect(((await res.json()) as { user: { kind: string; name: string } }).user).toMatchObject({
      kind: 'google',
      name: 'Alice',
    });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('ignores a forged or foreign session cookie', async () => {
    const forged = await sign({ id: 'google:admin', name: 'Root', kind: 'google' }, 'wrong-secret', 60_000);
    const res = await call('/api/me', withCookie(`session=${forged}`));
    expect(await res.json()).toEqual({ user: null });
  });

  it('signs out by clearing the cookie', async () => {
    const res = await call('/api/logout', { method: 'POST' });
    expect(res.headers.get('set-cookie')).toMatch(/session=;/);
  });

  it('answers unknown API paths with a JSON 404', async () => {
    const res = await call('/api/nope');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not found' });
  });
});

describe('dev login', () => {
  it('does not exist unless DEV_LOGIN=1', async () => {
    expect((await call('/api/dev/login?name=Alice')).status).toBe(404);
    expect((await call('/api/dev/login?name=Alice', {}, makeEnv({ DEV_LOGIN: '0' }))).status).toBe(404);
  });

  it('fakes a Google login locally', async () => {
    const res = await call('/api/dev/login?name=Alice', {}, makeEnv({ DEV_LOGIN: '1' }));
    expect(((await res.json()) as { user: unknown }).user).toEqual({
      id: 'google:dev-alice',
      name: 'Alice',
      kind: 'google',
    });
  });
});

describe('Google login', () => {
  const configured = makeEnv({ GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'csecret' });

  it('says so when it is not configured', async () => {
    expect((await call('/api/auth/google')).status).toBe(501);
  });

  it('sends the user to Google with a state we can check later', async () => {
    const res = await call('/api/auth/google?next=/t/ABCDEF', {}, configured);
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get('location')!);
    expect(to.host).toBe('accounts.google.com');
    expect(to.searchParams.get('redirect_uri')).toBe(`${BASE}/api/auth/google/callback`);
    expect(to.searchParams.get('state')).toBeTruthy();
    expect(res.headers.get('set-cookie')).toMatch(/oauth=/);
  });

  async function callbackWith(opts: { state?: string; next?: string; code?: string | null; google?: Response | null }) {
    const start = await call(`/api/auth/google?next=${encodeURIComponent(opts.next ?? '/')}`, {}, configured);
    const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
    const profile =
      opts.google === undefined ? new Response(JSON.stringify({ sub: '42', name: 'Alice G' })) : opts.google;
    vi.stubGlobal('fetch', async (url: string | URL | Request) => {
      if (String(url).includes('token'))
        return profile === null
          ? new Response('no', { status: 400 })
          : new Response(JSON.stringify({ access_token: 'tok' }));
      return profile ?? new Response('x', { status: 500 });
    });
    const code = opts.code === null ? '' : `code=${opts.code ?? 'abc'}&`;
    return call(
      `/api/auth/google/callback?${code}state=${opts.state ?? state}`,
      withCookie(cookiesFrom(start)),
      configured,
    );
  }

  it('logs the user in and returns them to where they were going', async () => {
    const res = await callbackWith({ next: '/t/ABCDEF' });
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/t/ABCDEF');
    const me = (await (await call('/api/me', withCookie(cookiesFrom(res)))).json()) as { user: unknown };
    expect(me.user).toMatchObject({ id: 'google:42', name: 'Alice G', kind: 'google' });
  });

  it('never redirects off-site after login', async () => {
    expect((await callbackWith({ next: '//evil.example' })).headers.get('location')).toBe('/');
    expect((await callbackWith({ next: 'https://evil.example' })).headers.get('location')).toBe('/');
  });

  it('refuses a callback whose state does not match', async () => {
    expect((await callbackWith({ state: 'forged' })).status).toBe(400);
  });

  it('refuses a callback without a code, or without the state cookie', async () => {
    expect((await callbackWith({ code: null })).status).toBe(400);
    expect((await call('/api/auth/google/callback?code=a&state=b', {}, configured)).status).toBe(400);
  });

  it('refuses a callback with an expired state cookie', async () => {
    const stale = await sign({ state: 's', next: '/' }, SECRET, -1);
    const res = await call('/api/auth/google/callback?code=a&state=s', withCookie(`oauth=${stale}`), configured);
    expect(res.status).toBe(400);
  });

  it('fails cleanly when Google refuses', async () => {
    expect((await callbackWith({ google: null })).status).toBe(400);
  });
});

describe('creating tables', () => {
  it('needs a Google login', async () => {
    expect((await call('/api/tables', json(SETTINGS))).status).toBe(401);
    const { cookie } = await guestCookie();
    expect((await call('/api/tables', withCookie(cookie, json(SETTINGS)))).status).toBe(401);
  });

  it('creates a table for a Google user and makes them the host', async () => {
    const tables = fakeTables();
    const env = makeEnv({ TABLES: tables.binding });
    const cookie = await googleCookie(env);
    const res = await call('/api/tables', withCookie(cookie, json(SETTINGS)), env);
    const { id } = (await res.json()) as { id: string };
    expect(id).toMatch(/^[A-Z2-9]{6}$/);
    expect(tables.calls).toHaveLength(1);
    expect(tables.calls[0]!.id).toBe(id);
    expect(JSON.parse(tables.calls[0]!.body!)).toEqual({
      settings: SETTINGS,
      hostId: 'google:dev-alice',
      hostName: 'Alice',
    });
  });

  it('rejects an unreadable body', async () => {
    const env = makeEnv();
    const cookie = await googleCookie(env);
    expect((await call('/api/tables', withCookie(cookie, { method: 'POST', body: 'nope' }), env)).status).toBe(400);
  });

  it('tries another code when one is taken', async () => {
    let n = 0;
    const tables = fakeTables(() => new Response('exists', { status: n++ < 2 ? 409 : 200 }));
    const env = makeEnv({ TABLES: tables.binding });
    const cookie = await googleCookie(env);
    const res = await call('/api/tables', withCookie(cookie, json(SETTINGS)), env);
    expect(res.status).toBe(200);
    expect(tables.calls).toHaveLength(3);
  });

  it('gives up after five collisions', async () => {
    const tables = fakeTables(() => new Response('exists', { status: 409 }));
    const env = makeEnv({ TABLES: tables.binding });
    const cookie = await googleCookie(env);
    const res = await call('/api/tables', withCookie(cookie, json(SETTINGS)), env);
    expect(res.status).toBe(500);
    expect(tables.calls).toHaveLength(5);
  });

  it("passes on the table's complaint about bad settings", async () => {
    const env = makeEnv({
      TABLES: fakeTables(() => new Response('big blind must exceed small blind', { status: 400 })).binding,
    });
    const cookie = await googleCookie(env);
    const res = await call('/api/tables', withCookie(cookie, json(SETTINGS)), env);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'big blind must exceed small blind' });
  });
});

describe('finding a table', () => {
  it('rejects malformed codes without asking the table', async () => {
    const tables = fakeTables();
    for (const code of ['ABC', 'ABCDEFG', 'ABC-EF']) {
      expect((await call(`/api/tables/${code}`, {}, makeEnv({ TABLES: tables.binding }))).status).toBe(400);
    }
    expect(tables.calls).toHaveLength(0);
  });

  it('says whether a table exists, ignoring case', async () => {
    const tables = fakeTables();
    const env = makeEnv({ TABLES: tables.binding });
    expect(await (await call('/api/tables/abcdef', {}, env)).json()).toEqual({ exists: true });
    expect(tables.calls[0]!.id).toBe('ABCDEF');
    const missing = makeEnv({ TABLES: fakeTables(() => new Response('no', { status: 404 })).binding });
    expect((await call('/api/tables/ABCDEF', {}, missing)).status).toBe(404);
  });
});

describe('table WebSocket', () => {
  it('needs a session, guest or Google', async () => {
    expect((await call('/api/tables/ABCDEF/ws')).status).toBe(401);
  });

  it('rejects malformed codes', async () => {
    const { cookie } = await guestCookie();
    expect((await call('/api/tables/NOPE/ws', withCookie(cookie))).status).toBe(400);
  });

  it('forwards the connection with the identity from the session, not from the client', async () => {
    const tables = fakeTables();
    const env = makeEnv({ TABLES: tables.binding });
    const { cookie } = await guestCookie('Zed', env);
    await call(
      '/api/tables/abcdef/ws',
      withCookie(cookie, { headers: { upgrade: 'websocket', 'x-player-id': 'google:admin', 'x-player-name': 'Root' } }),
      env,
    );
    const seen: TableCall | undefined = tables.calls[0];
    expect(seen?.id).toBe('ABCDEF');
    expect(seen?.url).toBe('https://table/ws');
    expect(seen?.headers.get('x-player-id')).toMatch(/^guest:/);
    expect(seen?.headers.get('x-player-name')).toBe('Zed');
    expect(seen?.headers.get('upgrade')).toBe('websocket');
  });
});
