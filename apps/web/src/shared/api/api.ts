import type { TableSettings } from '@poker/table';

export interface User {
  id: string;
  name: string;
  kind: 'google' | 'guest';
}

const json = { 'content-type': 'application/json' };

export async function getMe(): Promise<User | null> {
  const res = await fetch('/api/me');
  return res.ok ? ((await res.json()) as { user: User | null }).user : null;
}

export async function guestLogin(name: string): Promise<User> {
  const res = await fetch('/api/guest', { method: 'POST', headers: json, body: JSON.stringify({ name }) });
  if (!res.ok)
    throw new Error(
      ((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Could not continue as guest',
    );
  return ((await res.json()) as { user: User }).user;
}

export async function logout(): Promise<void> {
  await fetch('/api/logout', { method: 'POST' });
}

export async function createTable(settings: TableSettings): Promise<string> {
  const res = await fetch('/api/tables', { method: 'POST', headers: json, body: JSON.stringify(settings) });
  const body = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
  if (!res.ok || !body.id) throw new Error(body.error ?? 'Could not create table');
  return body.id;
}

export async function tableExists(id: string): Promise<boolean> {
  const res = await fetch(`/api/tables/${encodeURIComponent(id)}`);
  return res.ok;
}

export const googleLoginUrl = (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`;
