import type { TableDO } from './table-do/TableDO';
import type { Session } from './auth/session';

export interface Env {
  TABLES: DurableObjectNamespace<TableDO>;
  ASSETS: Fetcher;
  SESSION_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  /** Local development only. */
  DEV_LOGIN?: string;
}

/** The Hono environment: bindings plus the session the middleware attaches to each request. */
export type AppEnv = { Bindings: Env; Variables: { session: Session | null } };
