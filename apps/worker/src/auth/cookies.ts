import type { Context } from 'hono';
import { setCookie } from 'hono/cookie';
import type { AppEnv } from '../env';
import { type Session, sign } from './session';

export const SESSION_TTL = 30 * 24 * 60 * 60 * 1000;

/** Cookie attributes: HttpOnly always, Secure whenever the request came in over https. */
export const cookieOptions = (url: string, maxAgeMs: number) => ({
  httpOnly: true,
  secure: new URL(url).protocol === 'https:',
  sameSite: 'Lax' as const,
  path: '/',
  maxAge: Math.floor(maxAgeMs / 1000),
});

export async function startSession(c: Context<AppEnv>, session: Session): Promise<void> {
  const token = await sign(session, c.env.SESSION_SECRET, SESSION_TTL);
  setCookie(c, 'session', token, cookieOptions(c.req.url, SESSION_TTL));
}
