import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { D1ProfileStore } from '../profiles/store';
import { cookiesFrom, makeEnv } from '../test/helpers';
import { sqliteD1 } from '../test/sqliteD1';
import type { Env } from '../env';

const app = createApp();
const BASE = 'https://p3.example';
const PHOTO = 'https://lh3.googleusercontent.com/a/abc=s96-c';
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

let env: Env;
beforeEach(() => void (env = makeEnv({ DB: sqliteD1(), DEV_LOGIN: '1' })));
afterEach(() => vi.unstubAllGlobals());

const call = (path: string, init: RequestInit = {}, e = env) => app.request(BASE + path, init, e);
const as = (cookie: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...(init.headers as object), cookie },
});
const putJson = (cookie: string, body: unknown): RequestInit =>
  as(cookie, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const putPicture = (cookie: string, body: BodyInit): RequestInit => as(cookie, { method: 'PUT', body });

const googleCookie = async (name = 'Alice') => cookiesFrom(await call(`/api/dev/login?name=${name}`));
const guestCookie = async () =>
  cookiesFrom(
    await call('/api/guest', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Zed' }),
    }),
  );
const profileOf = async (cookie: string) =>
  (await (await call('/api/profile', as(cookie))).json()) as {
    enabled: boolean;
    profile: Record<string, unknown> | null;
  };
const idOf = (name: string) => encodeURIComponent(`google:dev-${name.toLowerCase()}`);

describe('who can have a profile', () => {
  it('asks a visitor with no session to sign in', async () => {
    expect((await call('/api/profile')).status).toBe(401);
    expect((await call('/api/profile', putJson('', { name: 'X' }))).status).toBe(401);
  });

  it('gives a guest nothing to edit, and refuses their changes', async () => {
    const guest = await guestCookie();
    expect(await profileOf(guest)).toEqual({ enabled: false, profile: null });
    expect((await call('/api/profile', putJson(guest, { name: 'X' }))).status).toBe(403);
    expect((await call('/api/profile/avatar', putPicture(guest, PNG))).status).toBe(403);
  });

  it('says so when this server has no database, instead of failing', async () => {
    const bare = makeEnv({ DEV_LOGIN: '1' });
    const cookie = cookiesFrom(await call('/api/dev/login?name=Alice', {}, bare));
    expect(await (await call('/api/profile', as(cookie), bare)).json()).toEqual({ enabled: false, profile: null });
    expect((await call('/api/profile', putJson(cookie, { name: 'X' }), bare)).status).toBe(503);
    expect((await call(`/api/avatar/${idOf('Alice')}`, {}, bare)).status).toBe(404);
  });
});

describe('the name', () => {
  it('starts as the name Google gave, and is created on first look for older accounts', async () => {
    const cookie = await googleCookie('Alice');
    const { enabled, profile } = await profileOf(cookie);
    expect(enabled).toBe(true);
    expect(profile).toMatchObject({ name: 'Alice', avatarMode: 'generated', hasUpload: false });
  });

  it('changes the name everywhere it is used: the profile and the session tables read', async () => {
    const cookie = await googleCookie('Alice');
    const res = await call('/api/profile', putJson(cookie, { name: '  Ace of Spades and more  ' }));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { profile: { name: string } }).profile.name).toBe('Ace of Spades and mo');
    const fresh = cookiesFrom(res);
    const me = (await (await call('/api/me', as(fresh))).json()) as { user: { name: string; id: string } };
    expect(me.user).toMatchObject({ name: 'Ace of Spades and mo', id: 'google:dev-alice' });
    expect((await profileOf(fresh)).profile).toMatchObject({ name: 'Ace of Spades and mo' });
  });

  it('refuses an empty or missing name, and leaves the old one', async () => {
    const cookie = await googleCookie('Alice');
    for (const name of ['', '   ', 42, null]) {
      expect((await call('/api/profile', putJson(cookie, { name }))).status, String(name)).toBe(400);
    }
    expect((await profileOf(cookie)).profile).toMatchObject({ name: 'Alice' });
  });

  it('is kept when signing in again later', async () => {
    const cookie = await googleCookie('Alice');
    await call('/api/profile', putJson(cookie, { name: 'Ace' }));
    const again = cookiesFrom(await call('/api/dev/login?name=Alice'));
    const me = (await (await call('/api/me', as(again))).json()) as { user: { name: string } };
    expect(me.user.name).toBe('Ace');
  });
});

describe('uploading a picture', () => {
  it('stores a PNG, switches to it, and serves exactly those bytes to anyone', async () => {
    const cookie = await googleCookie('Alice');
    const res = await call('/api/profile/avatar', putPicture(cookie, PNG));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { profile: object }).profile).toMatchObject({
      avatarMode: 'upload',
      hasUpload: true,
    });

    const shown = await call(`/api/avatar/${idOf('Alice')}`); // no cookie: pictures are public
    expect(shown.status).toBe(200);
    expect(shown.headers.get('content-type')).toBe('image/png');
    expect(shown.headers.get('x-content-type-options')).toBe('nosniff');
    expect(shown.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(shown.headers.get('cache-control')).toBe('private, no-cache');
    expect(new Uint8Array(await shown.arrayBuffer())).toEqual(PNG);
  });

  it('refuses anything that is not a PNG, JPEG or WebP, whatever it is called', async () => {
    const cookie = await googleCookie('Alice');
    for (const body of [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<html></html>',
      'GIF89a..',
    ]) {
      const res = await call(
        '/api/profile/avatar',
        as(cookie, { method: 'PUT', headers: { 'content-type': 'image/png' }, body }),
      );
      expect(res.status, body.slice(0, 12)).toBe(415);
    }
    expect((await call(`/api/avatar/${idOf('Alice')}`)).status).toBe(404);
  });

  it('refuses an empty body and one that is too big, by its declared size and by its real size', async () => {
    const cookie = await googleCookie('Alice');
    expect((await call('/api/profile/avatar', putPicture(cookie, new Uint8Array()))).status).toBe(400);
    const big = new Uint8Array(70_000);
    big.set(PNG);
    expect((await call('/api/profile/avatar', putPicture(cookie, big))).status).toBe(413);
    const lying = as(cookie, { method: 'PUT', body: PNG, headers: { 'content-length': '999999' } });
    expect((await call('/api/profile/avatar', lying)).status).toBe(413);
  });

  it('can be switched away from and back to, and removed', async () => {
    const cookie = await googleCookie('Alice');
    await call('/api/profile/avatar', putPicture(cookie, PNG));
    const away = await call('/api/profile', putJson(cookie, { avatarMode: 'generated' }));
    expect(((await away.json()) as { profile: object }).profile).toMatchObject({
      avatarMode: 'generated',
      hasUpload: true,
    });
    expect((await call(`/api/avatar/${idOf('Alice')}`)).status).toBe(404);
    await call('/api/profile', putJson(cookie, { avatarMode: 'upload' }));
    expect((await call(`/api/avatar/${idOf('Alice')}`)).status).toBe(200);

    const gone = await call('/api/profile/avatar', as(cookie, { method: 'DELETE' }));
    expect(((await gone.json()) as { profile: object }).profile).toMatchObject({
      hasUpload: false,
      avatarMode: 'generated',
    });
    expect((await call(`/api/avatar/${idOf('Alice')}`)).status).toBe(404);
  });

  it('will not select a picture that is not there', async () => {
    const cookie = await googleCookie('Alice'); // dev login has no Google photo and nothing uploaded
    expect((await call('/api/profile', putJson(cookie, { avatarMode: 'upload' }))).status).toBe(400);
    expect((await call('/api/profile', putJson(cookie, { avatarMode: 'google' }))).status).toBe(400);
    expect((await call('/api/profile', putJson(cookie, { avatarMode: 'bogus' }))).status).toBe(400);
  });
});

describe('the Google photo', () => {
  it('is what a picture request is sent to, until another one is chosen', async () => {
    await new D1ProfileStore(env.DB!).signIn('google:99', 'Pat', PHOTO, 1);
    const res = await call(`/api/avatar/${encodeURIComponent('google:99')}`);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(PHOTO);
  });

  it('is never offered for guests or strangers', async () => {
    expect((await call(`/api/avatar/${encodeURIComponent('guest:abc')}`)).status).toBe(404);
    expect((await call(`/api/avatar/${encodeURIComponent('google:nobody')}`)).status).toBe(404);
  });

  describe('at sign-in', () => {
    async function signIn(picture: string | undefined, e = env) {
      const start = await call(
        '/api/auth/google?next=%2F',
        {},
        { ...e, GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 's' },
      );
      const state = new URL(start.headers.get('location')!).searchParams.get('state')!;
      vi.stubGlobal('fetch', async (url: string | URL | Request) =>
        String(url).includes('token')
          ? new Response(JSON.stringify({ access_token: 'tok' }))
          : new Response(JSON.stringify({ sub: '42', name: 'Alice G', picture })),
      );
      return call(`/api/auth/google/callback?code=abc&state=${state}`, as(cookiesFrom(start)), {
        ...e,
        GOOGLE_CLIENT_ID: 'id',
        GOOGLE_CLIENT_SECRET: 's',
      });
    }

    it('keeps the photo Google sends, and uses it as the picture', async () => {
      const res = await signIn(PHOTO);
      const cookie = cookiesFrom(res);
      expect((await profileOf(cookie)).profile).toMatchObject({
        name: 'Alice G',
        avatarMode: 'google',
        hasGooglePhoto: true,
      });
      const shown = await call(`/api/avatar/${encodeURIComponent('google:42')}`);
      expect(shown.headers.get('location')).toBe(PHOTO);
    });

    it("ignores a picture address that is not Google's", async () => {
      const res = await signIn('https://evil.example/me.png');
      expect((await profileOf(cookiesFrom(res))).profile).toMatchObject({
        hasGooglePhoto: false,
        avatarMode: 'generated',
      });
    });

    it('still signs in when the database fails, for instance before it is migrated', async () => {
      const broken = makeEnv({
        DB: {
          prepare: () => {
            throw new Error('no such table: profiles');
          },
        } as unknown as D1Database,
      });
      const res = await signIn(PHOTO, broken);
      expect(res.status).toBe(302);
      const me = (await (await call('/api/me', as(cookiesFrom(res)), broken)).json()) as { user: { name: string } };
      expect(me.user.name).toBe('Alice G');
    });

    it('still signs in on a server without a database', async () => {
      const bare = makeEnv();
      const res = await signIn(PHOTO, bare);
      expect(res.status).toBe(302);
      const me = (await (await call('/api/me', as(cookiesFrom(res)), bare)).json()) as { user: { name: string } };
      expect(me.user.name).toBe('Alice G');
    });
  });
});

describe('picture caching: a change must show up the next time anyone looks', () => {
  const url = () => `/api/avatar/${idOf('Alice')}`;
  const seen = (etag: string | null): RequestInit => ({ headers: { 'if-none-match': etag ?? '' } });

  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('is checked with the server every time, answering "unchanged" without resending the picture', async () => {
    vi.setSystemTime(1000);
    const cookie = await googleCookie('Alice');
    await call('/api/profile/avatar', putPicture(cookie, PNG));
    const first = await call(url());
    expect(first.headers.get('cache-control')).toBe('private, no-cache');
    const etag = first.headers.get('etag');
    expect(etag).toBeTruthy();
    const again = await call(url(), seen(etag));
    expect(again.status).toBe(304);
    expect(await again.text()).toBe('');
    expect(again.headers.get('cache-control')).toBe('private, no-cache');
  });

  it('gets a new version tag whenever the picture or the choice changes, so nobody keeps the old one', async () => {
    const cookie = await googleCookie('Alice');
    vi.setSystemTime(1000);
    await call('/api/profile/avatar', putPicture(cookie, PNG));
    const first = (await call(url())).headers.get('etag');

    vi.setSystemTime(2000);
    await call(
      '/api/profile/avatar',
      putPicture(cookie, Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 9, 9, 9])),
    );
    const replaced = await call(url(), seen(first));
    expect(replaced.status).toBe(200); // not 304: the old tag no longer matches
    expect(replaced.headers.get('etag')).not.toBe(first);
  });

  it('never caches "no picture", so one chosen a moment later appears at once', async () => {
    const cookie = await googleCookie('Alice');
    vi.setSystemTime(1000);
    await call('/api/profile', putJson(cookie, { name: 'Alice' })); // profile exists, picture is generated
    const none = await call(url());
    expect(none.status).toBe(404);
    expect(none.headers.get('cache-control')).toBe('no-store');

    vi.setSystemTime(2000);
    await call('/api/profile/avatar', putPicture(cookie, PNG));
    expect((await call(url())).status).toBe(200);
  });

  it('covers a stranger, a guest and a server without a database the same way', async () => {
    for (const id of ['guest:abc', 'google:nobody']) {
      const res = await call(`/api/avatar/${encodeURIComponent(id)}`);
      expect(res.status).toBe(404);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    const bare = makeEnv({ DEV_LOGIN: '1' });
    expect((await call(url(), {}, bare)).headers.get('cache-control')).toBe('no-store');
  });

  it('applies to the Google photo redirect too, so switching back to it is seen', async () => {
    vi.setSystemTime(1000);
    await new D1ProfileStore(env.DB!).signIn('google:99', 'Pat', PHOTO, 1000);
    const id = encodeURIComponent('google:99');
    const redirect = await call(`/api/avatar/${id}`);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.get('cache-control')).toBe('private, no-cache');
    const etag = redirect.headers.get('etag');
    expect(etag).toBeTruthy();
    expect((await call(`/api/avatar/${id}`, seen(etag))).status).toBe(304);

    vi.setSystemTime(2000);
    const store = new D1ProfileStore(env.DB!);
    await store.setMode('google:99', 'generated', 2000);
    await store.setMode('google:99', 'google', 3000);
    const after = await call(`/api/avatar/${id}`, seen(etag));
    expect(after.status).toBe(302); // a different version, so it is sent again
    expect(after.headers.get('etag')).not.toBe(etag);
  });
});
