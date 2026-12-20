import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { type Session, verify } from './session';

/** Reads the signed session cookie (if valid) into `c.get('session')`. */
export const sessionMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  c.set('session', await verify<Session>(getCookie(c, 'session'), c.env.SESSION_SECRET));
  await next();
});
