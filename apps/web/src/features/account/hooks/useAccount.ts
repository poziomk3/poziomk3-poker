import { useCallback, useEffect, useState } from 'react';
import {
  type AvatarMode,
  type Profile,
  type User,
  getProfile,
  guestLogin,
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from '@/shared/api';
import { shrinkImage } from './shrinkImage';

export type Loaded =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  /** `enabled` is false when there is no saved profile to edit: for guests, and on a server without a database. */
  | { status: 'ready'; enabled: boolean; profile: Profile | null };

export interface Notice {
  kind: 'ok' | 'error';
  text: string;
}

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Everything the account page does: load the profile, and save a new name or picture. */
export function useAccount(user: User, onUser: (user: User) => void) {
  const guest = user.kind === 'guest';
  const [loaded, setLoaded] = useState<Loaded>(
    guest ? { status: 'ready', enabled: false, profile: null } : { status: 'loading' },
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (guest) return setLoaded({ status: 'ready', enabled: false, profile: null });
    let current = true;
    setLoaded({ status: 'loading' });
    getProfile()
      .then((r) => current && setLoaded({ status: 'ready', ...r }))
      .catch((e) => current && setLoaded({ status: 'failed', message: message(e, 'Could not load your profile') }));
    return () => void (current = false);
  }, [guest, user.id]);

  /** Runs a change, then shows the profile it returns everywhere (the top bar included). */
  const change = useCallback(
    async (job: () => Promise<Profile>, done: string) => {
      setBusy(true);
      setNotice(null);
      try {
        const profile = await job();
        setLoaded({ status: 'ready', enabled: true, profile });
        onUser({ ...user, name: profile.name, avatarVersion: profile.updatedAt });
        setNotice({ kind: 'ok', text: done });
      } catch (e) {
        setNotice({ kind: 'error', text: message(e, 'Something went wrong. Try again.') });
      } finally {
        setBusy(false);
      }
    },
    [user, onUser],
  );

  const rename = useCallback(
    async (name: string) => {
      if (!guest) return change(() => updateProfile({ name }), 'Name saved.');
      setBusy(true);
      setNotice(null);
      try {
        onUser({ ...(await guestLogin(name)), avatarVersion: user.avatarVersion });
        setNotice({ kind: 'ok', text: 'Name saved.' });
      } catch (e) {
        setNotice({ kind: 'error', text: message(e, 'Could not save the name.') });
      } finally {
        setBusy(false);
      }
    },
    [guest, change, onUser, user.avatarVersion],
  );

  const choose = useCallback(
    (avatarMode: AvatarMode) => change(() => updateProfile({ avatarMode }), 'Picture changed.'),
    [change],
  );

  const upload = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) return setNotice({ kind: 'error', text: 'Choose a picture file.' });
      setBusy(true);
      setNotice(null);
      let picture: Blob | null;
      try {
        picture = await shrinkImage(file);
      } catch {
        setBusy(false);
        return setNotice({ kind: 'error', text: 'We could not read that picture. Try a PNG or JPEG.' });
      }
      if (!picture) {
        setBusy(false);
        return setNotice({ kind: 'error', text: 'That picture is too detailed to shrink. Try another one.' });
      }
      return change(() => uploadAvatar(picture), 'Picture saved.');
    },
    [change],
  );

  const removeUpload = useCallback(() => change(removeAvatar, 'Picture removed.'), [change]);

  return { loaded, busy, notice, rename, choose, upload, removeUpload };
}
