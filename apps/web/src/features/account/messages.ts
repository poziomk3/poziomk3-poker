import { createMessages } from '@/shared/i18n';

export const { useText, translator } = createMessages({
  en: {
    'page.title': 'Your account',
    'tag.guest': 'Guest',
    'tag.google': 'Google account',
    loading: 'Loading your profile…',
    signIn: 'Sign in with Google',
    'signedOut.text':
      'Sign in with Google to keep a name and picture across devices and to create tables. Friends who only join a table as guests get a simple profile once they have sat down.',
    'guest.note':
      'You are playing as a guest. Your name and picture stay in this browser. Sign in with Google to keep a profile, choose a picture and play on any device.',
    notEnabled:
      'Saved profiles are not switched on for this server yet, so a name change lasts only until you sign in again.',

    'name.label': 'Display name',
    'name.hint': 'Other players see this at the table. Up to 20 characters.',
    'name.save': 'Save name',

    'picture.legend': 'Picture',
    'picture.google.label': 'Google photo',
    'picture.google.hint': 'The photo from your Google account.',
    'picture.google.missing': 'Google did not give us a photo.',
    'picture.upload.label': 'Your own picture',
    'picture.upload.hint': 'The picture you uploaded.',
    'picture.upload.missing': 'Upload one below.',
    'picture.generated.label': 'Generated',
    'picture.generated.hint': 'A pattern made from your id. Always the same one.',
    'upload.first': 'Upload a picture',
    'upload.another': 'Upload a different picture',
    'upload.remove': 'Remove my picture',
    'upload.note': 'It is cropped to a square and shrunk to a few KB in your browser first.',

    'notice.nameSaved': 'Name saved.',
    'notice.pictureChanged': 'Picture changed.',
    'notice.pictureSaved': 'Picture saved.',
    'notice.pictureRemoved': 'Picture removed.',
    'error.load': 'Could not load your profile',
    'error.generic': 'Something went wrong. Try again.',
    'error.name': 'Could not save the name.',
    'error.notPicture': 'Choose a picture file.',
    'error.unreadable': 'We could not read that picture. Try a PNG or JPEG.',
    'error.tooDetailed': 'That picture is too detailed to shrink. Try another one.',
  },
});

/** What a component or pure function needs to turn a message key into text. */
export type Text = ReturnType<typeof translator>;
