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
import { useText } from '../messages';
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
  const t = useText();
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
      .catch((e) => current && setLoaded({ status: 'failed', message: message(e, t('error.load')) }));
    return () => void (current = false);
  }, [guest, user.id, t]);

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
        setNotice({ kind: 'error', text: message(e, t('error.generic')) });
      } finally {
        setBusy(false);
      }
    },
    [user, onUser, t],
  );

  const rename = useCallback(
    async (name: string) => {
      if (!guest) return change(() => updateProfile({ name }), t('notice.nameSaved'));
      setBusy(true);
      setNotice(null);
      try {
        onUser({ ...(await guestLogin(name)), avatarVersion: user.avatarVersion });
        setNotice({ kind: 'ok', text: t('notice.nameSaved') });
      } catch (e) {
        setNotice({ kind: 'error', text: message(e, t('error.name')) });
      } finally {
        setBusy(false);
      }
    },
    [guest, change, onUser, user.avatarVersion, t],
  );

  const choose = useCallback(
    (avatarMode: AvatarMode) => change(() => updateProfile({ avatarMode }), t('notice.pictureChanged')),
    [change, t],
  );

  const upload = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) return setNotice({ kind: 'error', text: t('error.notPicture') });
      setBusy(true);
      setNotice(null);
      let picture: Blob | null;
      try {
        picture = await shrinkImage(file);
      } catch {
        setBusy(false);
        return setNotice({ kind: 'error', text: t('error.unreadable') });
      }
      if (!picture) {
        setBusy(false);
        return setNotice({ kind: 'error', text: t('error.tooDetailed') });
      }
      return change(() => uploadAvatar(picture), t('notice.pictureSaved'));
    },
    [change, t],
  );

  const removeUpload = useCallback(() => change(removeAvatar, t('notice.pictureRemoved')), [change, t]);

  return { loaded, busy, notice, rename, choose, upload, removeUpload };
}
