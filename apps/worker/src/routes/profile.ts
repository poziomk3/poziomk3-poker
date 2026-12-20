import { type Context, Hono } from 'hono';
import { startSession } from '../auth/cookies';
import { cleanName } from '../auth/names';
import type { Session } from '../auth/session';
import type { AppEnv } from '../env';
import {
  type AvatarMode,
  MAX_AVATAR_BYTES,
  type Profile,
  type ProfileStore,
  profilesOf,
  sniffImage,
} from '../profiles';

export const profile = new Hono<AppEnv>();

const MODES: readonly AvatarMode[] = ['google', 'upload', 'generated'];

type Account = { session: Session; store: ProfileStore } | { reply: Response };

/** Profiles belong to signed-in Google players, and need the database. Anyone else gets the right refusal. */
function account(c: Context<AppEnv>): Account {
  const session = c.get('session');
  if (!session) return { reply: c.json({ error: 'sign in first' }, 401) };
  if (session.kind !== 'google') return { reply: c.json({ error: 'sign in with Google to keep a profile' }, 403) };
  const store = profilesOf(c.env);
  if (!store) return { reply: c.json({ error: 'profiles are not available on this server' }, 503) };
  return { session, store };
}

/** The saved profile, created from the session the first time it is needed (for accounts older than profiles). */
async function load({ session, store }: { session: Session; store: ProfileStore }): Promise<Profile> {
  return (await store.get(session.id)) ?? store.signIn(session.id, session.name, null, Date.now());
}

profile.get('/profile', async (c) => {
  const session = c.get('session');
  if (!session) return c.json({ error: 'sign in first' }, 401);
  const store = profilesOf(c.env);
  // Guests, and servers without a database, have no saved profile: the page shows what it can without one.
  if (session.kind !== 'google' || !store) return c.json({ enabled: false, profile: null });
  return c.json({ enabled: true, profile: await load({ session, store }) });
});

profile.put('/profile', async (c) => {
  const a = account(c);
  if ('reply' in a) return a.reply;
  const body = await c.req.json<{ name?: unknown; avatarMode?: unknown }>().catch(() => ({}) as Record<string, never>);
  let current = await load(a);
  const now = Date.now();

  if (body.avatarMode !== undefined) {
    const mode = MODES.find((m) => m === body.avatarMode);
    if (!mode) return c.json({ error: 'unknown picture choice' }, 400);
    if (mode === 'upload' && !current.hasUpload) return c.json({ error: 'upload a picture first' }, 400);
    if (mode === 'google' && !current.hasGooglePhoto) return c.json({ error: 'Google gave us no photo' }, 400);
    current = (await a.store.setMode(a.session.id, mode, now)) ?? current;
  }
  if (body.name !== undefined) {
    const name = cleanName(body.name);
    if (!name) return c.json({ error: 'name required' }, 400);
    current = (await a.store.rename(a.session.id, name, now)) ?? current;
    await startSession(c, { ...a.session, name }); // tables read the name from the session
  }
  return c.json({ profile: current });
});

profile.put('/profile/avatar', async (c) => {
  const a = account(c);
  if ('reply' in a) return a.reply;
  if (Number(c.req.header('content-length') ?? 0) > MAX_AVATAR_BYTES) return c.json({ error: 'picture too big' }, 413);
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.length === 0) return c.json({ error: 'no picture sent' }, 400);
  if (bytes.length > MAX_AVATAR_BYTES) return c.json({ error: 'picture too big' }, 413);
  const type = sniffImage(bytes);
  if (!type) return c.json({ error: 'use a PNG, JPEG or WebP picture' }, 415);
  await load(a);
  return c.json({ profile: await a.store.saveUpload(a.session.id, { type, bytes }, Date.now()) });
});

profile.delete('/profile/avatar', async (c) => {
  const a = account(c);
  if ('reply' in a) return a.reply;
  await load(a);
  return c.json({ profile: await a.store.removeUpload(a.session.id, Date.now()) });
});

/** A player's picture, for anyone: tables show it next to their name. No picture is a 404 and the page draws one. */
profile.get('/avatar/:id', async (c) => {
  const id = c.req.param('id');
  const store = profilesOf(c.env);
  // "No picture" is never cached: the player may pick one a moment later, and a stale "none" would hide it.
  const none = () => new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  if (!store || !id.startsWith('google:')) return none();
  const avatar = await store.avatar(id);
  if (!avatar) return none();

  // A picture is looked up again every time, but costs nothing to confirm: the version changes exactly when the picture
  // or the choice does, so a browser (or a friend's) never keeps showing an old one.
  const etag = `"${avatar.version}-${avatar.kind}"`;
  const headers = { 'cache-control': 'private, no-cache', etag };
  if (c.req.header('if-none-match') === etag) return new Response(null, { status: 304, headers });
  if (avatar.kind === 'google')
    return new Response(null, { status: 302, headers: { ...headers, location: avatar.url } });
  return new Response(avatar.bytes, {
    headers: {
      ...headers,
      'content-type': avatar.type,
      // Served from our own address, so make sure a browser can never treat it as anything but a picture.
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
    },
  });
});
