import type { TableDO } from './table-do';

export interface Env {
  TABLES: DurableObjectNamespace<TableDO>;
  ASSETS: Fetcher;
  SESSION_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  /** Local development only. */
  DEV_LOGIN?: string;
}
