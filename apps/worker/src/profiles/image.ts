/** Largest uploaded picture we keep. The browser shrinks pictures to about 192 px first, so real ones are far smaller. */
export const MAX_AVATAR_BYTES = 64 * 1024;

export type AvatarType = 'image/png' | 'image/jpeg' | 'image/webp';

/**
 * What kind of picture these bytes are, judged by the bytes themselves and not by what the uploader claims.
 * Anything else (SVG, HTML, scripts...) is refused, because the picture is served back from our own address.
 */
export function sniffImage(bytes: Uint8Array): AvatarType | null {
  const at = (i: number, ...sig: number[]) => sig.every((b, k) => bytes[i + k] === b);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp'; // RIFF....WEBP
  return null;
}

export const toBase64 = (bytes: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

export const fromBase64 = (b64: string): Uint8Array => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** Google's pictures are served from googleusercontent.com. Anything else is not kept (we redirect to it later). */
export function cleanGooglePicture(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > 500) return null;
  try {
    const u = new URL(url);
    const ok =
      u.protocol === 'https:' &&
      (u.hostname === 'googleusercontent.com' || u.hostname.endsWith('.googleusercontent.com'));
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}
