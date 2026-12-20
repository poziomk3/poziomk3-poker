import { cropSquare } from '../lib/cropSquare';
import { shrinkToFit } from '../lib/shrinkToFit';

/** The server keeps pictures up to 64 KB. Stay a little under it. */
export const MAX_PICTURE_BYTES = 60_000;

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));

/**
 * Cuts the middle square out of a picture and shrinks it to a few KB, in the browser, so nobody uploads a 12 MB photo.
 * Returns null when the picture cannot be made small enough. Throws when the file is not a picture at all.
 */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file);
  try {
    const crop = cropSquare(bitmap.width, bitmap.height);
    return await shrinkToFit(async ({ side, quality }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = side;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(bitmap, crop.x, crop.y, crop.side, crop.side, 0, 0, side, side);
      const webp = await encode(canvas, 'image/webp', quality);
      // Some browsers cannot make WebP and quietly hand back a PNG, which is much bigger. JPEG is the safe choice then.
      return webp?.type === 'image/webp' ? webp : encode(canvas, 'image/jpeg', quality);
    }, MAX_PICTURE_BYTES);
  } finally {
    bitmap.close();
  }
}
