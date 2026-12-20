import type { AvatarMode, Profile } from '@/shared/api';

export interface PictureOption {
  mode: AvatarMode;
  label: string;
  hint: string;
  /** Whether it can be chosen right now. */
  available: boolean;
}

/** The pictures a signed-in player can pick between, and which of them are ready to use. */
export function pictureOptions(profile: Pick<Profile, 'hasGooglePhoto' | 'hasUpload'>): PictureOption[] {
  return [
    {
      mode: 'google',
      label: 'Google photo',
      hint: profile.hasGooglePhoto ? 'The photo from your Google account.' : 'Google did not give us a photo.',
      available: profile.hasGooglePhoto,
    },
    {
      mode: 'upload',
      label: 'Your own picture',
      hint: profile.hasUpload ? 'The picture you uploaded.' : 'Upload one below.',
      available: profile.hasUpload,
    },
    {
      mode: 'generated',
      label: 'Generated',
      hint: 'A pattern made from your id. Always the same one.',
      available: true,
    },
  ];
}
