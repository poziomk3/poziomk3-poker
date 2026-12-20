import type { TableSettings } from '@poker/table';

export interface User {
  id: string;
  name: string;
  kind: 'google' | 'guest';
  /** Set in this browser after the picture changes, so the new one is fetched instead of the cached one. */
  avatarVersion?: number;
}

export type AvatarMode = 'google' | 'upload' | 'generated';

/** A signed-in player's saved profile (see `apps/worker/src/profiles`). */
export interface Profile {
  name: string;
  avatarMode: AvatarMode;
  hasGooglePhoto: boolean;
  hasUpload: boolean;
  updatedAt: number;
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

async function failure(res: Response, fallback: string): Promise<Error> {
  return new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? fallback);
}

/** `enabled` is false for guests and on servers without a database: there is no saved profile to edit. */
export async function getProfile(): Promise<{ enabled: boolean; profile: Profile | null }> {
  const res = await fetch('/api/profile');
  if (!res.ok) throw await failure(res, 'Could not load your profile');
  return (await res.json()) as { enabled: boolean; profile: Profile | null };
}

export async function updateProfile(change: { name?: string; avatarMode?: AvatarMode }): Promise<Profile> {
  const res = await fetch('/api/profile', { method: 'PUT', headers: json, body: JSON.stringify(change) });
  if (!res.ok) throw await failure(res, 'Could not save your profile');
  return ((await res.json()) as { profile: Profile }).profile;
}

/** Sends a picture (already shrunk by the browser) and makes it the one in use. */
export async function uploadAvatar(picture: Blob): Promise<Profile> {
  const res = await fetch('/api/profile/avatar', { method: 'PUT', body: picture });
  if (!res.ok) throw await failure(res, 'Could not upload the picture');
  return ((await res.json()) as { profile: Profile }).profile;
}

export async function removeAvatar(): Promise<Profile> {
  const res = await fetch('/api/profile/avatar', { method: 'DELETE' });
  if (!res.ok) throw await failure(res, 'Could not remove the picture');
  return ((await res.json()) as { profile: Profile }).profile;
}
