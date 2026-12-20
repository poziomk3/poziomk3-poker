import type { Env } from '../env';
import { D1ProfileStore, type ProfileStore } from './store';

export { MAX_AVATAR_BYTES, cleanGooglePicture, sniffImage } from './image';
export type { AvatarMode, Profile, ProfileStore } from './store';

/** The profile store, or null when this deployment has no database bound (profiles are then simply not offered). */
export const profilesOf = (env: Env): ProfileStore | null => (env.DB ? new D1ProfileStore(env.DB) : null);
