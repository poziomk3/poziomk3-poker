import type { AvatarMode, Profile } from '@/shared/api';
import type { Text } from '../messages';

export interface PictureOption {
  mode: AvatarMode;
  label: string;
  hint: string;
  /** Whether it can be chosen right now. */
  available: boolean;
}

/** The pictures a signed-in player can pick between, and which of them are ready to use. */
export function pictureOptions(profile: Pick<Profile, 'hasGooglePhoto' | 'hasUpload'>, t: Text): PictureOption[] {
  return [
    {
      mode: 'google',
      label: t('picture.google.label'),
      hint: profile.hasGooglePhoto ? t('picture.google.hint') : t('picture.google.missing'),
      available: profile.hasGooglePhoto,
    },
    {
      mode: 'upload',
      label: t('picture.upload.label'),
      hint: profile.hasUpload ? t('picture.upload.hint') : t('picture.upload.missing'),
      available: profile.hasUpload,
    },
    {
      mode: 'generated',
      label: t('picture.generated.label'),
      hint: t('picture.generated.hint'),
      available: true,
    },
  ];
}
