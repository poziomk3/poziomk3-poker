import { createMessages } from '@/shared/i18n';

/** What the person sees when a request fails and the server gave no reason of its own. */
export const { useText } = createMessages({
  en: {
    'error.guest': 'Could not continue as guest',
    'error.createTable': 'Could not create table',
    'error.loadProfile': 'Could not load your profile',
    'error.saveProfile': 'Could not save your profile',
    'error.upload': 'Could not upload the picture',
    'error.removePicture': 'Could not remove the picture',
    'error.generic': 'Something went wrong. Try again.',
  },
});
