import { useCallback } from 'react';
import { useText } from './messages';

/** Which request failed, so the screen can say so in the person's language when the server gave no reason. */
export type ApiErrorCode = 'guest' | 'createTable' | 'loadProfile' | 'saveProfile' | 'upload' | 'removePicture';

/** A failed request. `message` is the server's own reason, or empty when it gave none. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: ApiErrorCode,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Turns anything a request threw into text for the screen. */
export function useErrorText(): (error: unknown) => string {
  const t = useText();
  return useCallback(
    (error) => {
      if (error instanceof Error && error.message) return error.message;
      return error instanceof ApiError ? t(`error.${error.code}`) : t('error.generic');
    },
    [t],
  );
}
