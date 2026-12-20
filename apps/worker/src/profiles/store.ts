import { type AvatarType, fromBase64, toBase64 } from './image';

export type AvatarMode = 'google' | 'upload' | 'generated';

export interface Profile {
  playerId: string;
  name: string;
  avatarMode: AvatarMode;
  hasGooglePhoto: boolean;
  hasUpload: boolean;
  /** Changes whenever the name or picture does, so a browser can tell its cached picture is stale. */
  updatedAt: number;
}

export interface StoredAvatar {
  type: AvatarType;
  bytes: Uint8Array;
}

/** What to show for a player right now, and the version of it: a picture changes exactly when its version does. */
export type ServedAvatar = { version: number } & (
  ({ kind: 'upload' } & StoredAvatar) | { kind: 'google'; url: string }
);

/** Where profiles are kept. D1 in production, an in-memory SQLite in tests. */
export interface ProfileStore {
  get(playerId: string): Promise<Profile | null>;
  /** Called at every Google sign-in: creates the profile the first time and keeps the name chosen since. */
  signIn(playerId: string, googleName: string, googlePicture: string | null, now: number): Promise<Profile>;
  rename(playerId: string, name: string, now: number): Promise<Profile | null>;
  setMode(playerId: string, mode: AvatarMode, now: number): Promise<Profile | null>;
  saveUpload(playerId: string, avatar: StoredAvatar, now: number): Promise<Profile | null>;
  removeUpload(playerId: string, now: number): Promise<Profile | null>;
  /** The picture to serve for this player (their upload or Google photo, whichever the profile says), or null. */
  avatar(playerId: string): Promise<ServedAvatar | null>;
}

interface Row {
  player_id: string;
  name: string;
  google_picture: string | null;
  avatar_mode: AvatarMode;
  avatar_type: AvatarType | null;
  avatar_b64: string | null;
  updated_at: number;
}

const COLUMNS = 'player_id, name, google_picture, avatar_mode, avatar_type, avatar_b64, updated_at';

const toProfile = (r: Row): Profile => ({
  playerId: r.player_id,
  name: r.name,
  avatarMode: r.avatar_mode,
  hasGooglePhoto: r.google_picture !== null,
  hasUpload: r.avatar_b64 !== null,
  updatedAt: r.updated_at,
});

export class D1ProfileStore implements ProfileStore {
  constructor(private readonly db: D1Database) {}

  private row(playerId: string): Promise<Row | null> {
    return this.db.prepare(`SELECT ${COLUMNS} FROM profiles WHERE player_id = ?1`).bind(playerId).first<Row>();
  }

  async get(playerId: string): Promise<Profile | null> {
    const r = await this.row(playerId);
    return r && toProfile(r);
  }

  async signIn(playerId: string, googleName: string, googlePicture: string | null, now: number): Promise<Profile> {
    await this.db
      .prepare(
        `INSERT INTO profiles (player_id, name, google_picture, avatar_mode, updated_at)
         VALUES (?1, ?2, ?3, CASE WHEN ?3 IS NULL THEN 'generated' ELSE 'google' END, ?4)
         ON CONFLICT (player_id) DO UPDATE SET
           -- A photo seen for the first time becomes the picture, unless one was already chosen. Accounts older than
           -- profiles were created without a photo and would otherwise stay generated for good.
           avatar_mode = CASE
             WHEN profiles.google_picture IS NULL AND excluded.google_picture IS NOT NULL
               AND profiles.avatar_mode = 'generated' THEN 'google'
             ELSE profiles.avatar_mode
           END,
           -- A different photo is a different picture: bump the version so nobody keeps showing the old one.
           updated_at = CASE
             WHEN profiles.google_picture IS NOT excluded.google_picture THEN excluded.updated_at
             ELSE profiles.updated_at
           END,
           google_picture = excluded.google_picture`,
      )
      .bind(playerId, googleName, googlePicture, now)
      .run();
    return toProfile((await this.row(playerId))!);
  }

  private async change(playerId: string, set: string, args: unknown[]): Promise<Profile | null> {
    const res = await this.db
      .prepare(`UPDATE profiles SET ${set} WHERE player_id = ?1`)
      .bind(playerId, ...args)
      .run();
    return res.meta.changes ? this.get(playerId) : null;
  }

  rename(playerId: string, name: string, now: number) {
    return this.change(playerId, 'name = ?2, updated_at = ?3', [name, now]);
  }

  setMode(playerId: string, mode: AvatarMode, now: number) {
    return this.change(playerId, 'avatar_mode = ?2, updated_at = ?3', [mode, now]);
  }

  saveUpload(playerId: string, avatar: StoredAvatar, now: number) {
    return this.change(playerId, "avatar_mode = 'upload', avatar_type = ?2, avatar_b64 = ?3, updated_at = ?4", [
      avatar.type,
      toBase64(avatar.bytes),
      now,
    ]);
  }

  removeUpload(playerId: string, now: number) {
    return this.change(
      playerId,
      `avatar_type = NULL, avatar_b64 = NULL, updated_at = ?2,
       avatar_mode = CASE WHEN avatar_mode = 'upload' THEN (CASE WHEN google_picture IS NULL THEN 'generated' ELSE 'google' END) ELSE avatar_mode END`,
      [now],
    );
  }

  async avatar(playerId: string): Promise<ServedAvatar | null> {
    const r = await this.row(playerId);
    if (!r) return null;
    if (r.avatar_mode === 'upload' && r.avatar_b64 && r.avatar_type)
      return { kind: 'upload', version: r.updated_at, type: r.avatar_type, bytes: fromBase64(r.avatar_b64) };
    if (r.avatar_mode === 'google' && r.google_picture)
      return { kind: 'google', version: r.updated_at, url: r.google_picture };
    return null;
  }
}
