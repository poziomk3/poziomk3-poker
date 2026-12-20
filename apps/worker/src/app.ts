import { Hono } from 'hono';
import { sessionMiddleware } from './auth/middleware';
import type { AppEnv } from './env';
import { auth } from './routes/auth';
import { dev } from './routes/dev';
import { me } from './routes/me';
import { profile } from './routes/profile';
import { tables } from './routes/tables';

/** The HTTP API. Anything not under /api/ is served by the static assets binding. */
export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('/api/*', sessionMiddleware);
  app.route('/api', me);
  app.route('/api', auth);
  app.route('/api', dev);
  app.route('/api', tables);
  app.route('/api', profile);
  app.all('/api/*', (c) => c.json({ error: 'not found' }, 404));
  return app;
}
