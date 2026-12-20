import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { cookieOptions, startSession } from '../auth/cookies';
import { cleanGooglePicture, profilesOf } from '../profiles';
import { fetchGoogleProfile, googleAuthUrl, safeNext } from '../auth/google';
import { cleanName } from '../auth/names';
import { randomId, sign, verify } from '../auth/session';
import type { AppEnv } from '../env';

export const auth = new Hono<AppEnv>();

const OAUTH_TTL = 10 * 60 * 1000;
const redirectUri = (url: string) => `${new URL(url).origin}/api/auth/google/callback`;

auth.get('/auth/google', async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) return c.text('Google login is not configured', 501);
  const state = randomId();
  const next = safeNext(c.req.query('next'));
  setCookie(
    c,
    'oauth',
    await sign({ state, next }, c.env.SESSION_SECRET, OAUTH_TTL),
    cookieOptions(c.req.url, OAUTH_TTL),
  );
  return c.redirect(googleAuthUrl({ clientId: c.env.GOOGLE_CLIENT_ID, redirectUri: redirectUri(c.req.url) }, state));
});

auth.get('/auth/google/callback', async (c) => {
  const saved = await verify<{ state: string; next: string }>(getCookie(c, 'oauth'), c.env.SESSION_SECRET);
  deleteCookie(c, 'oauth', { path: '/' });
  const code = c.req.query('code');
  if (!saved || !code || saved.state !== c.req.query('state')) return c.text('Login failed', 400);

  const profile = await fetchGoogleProfile(code, {
    clientId: c.env.GOOGLE_CLIENT_ID,
    clientSecret: c.env.GOOGLE_CLIENT_SECRET,
    redirectUri: redirectUri(c.req.url),
  });
  if (!profile) return c.text('Login failed', 400);

  const id = `google:${profile.sub}`;
  const googleName = cleanName(profile.name) || 'Player';
  // A name chosen on the account page wins over the one Google has. Signing in must work even if the database is down
  // or not migrated yet, so a failure here only means no saved profile this time.
  const stored = await profilesOf(c.env)
    ?.signIn(id, googleName, cleanGooglePicture(profile.picture), Date.now())
    .catch(() => null);
  await startSession(c, { id, name: stored?.name ?? googleName, kind: 'google' });
  return c.redirect(safeNext(saved.next));
});
