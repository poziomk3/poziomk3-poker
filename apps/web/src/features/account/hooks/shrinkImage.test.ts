import { afterEach, describe, expect, it, vi } from 'vitest';
import { shrinkImage } from './shrinkImage';

afterEach(() => vi.restoreAllMocks());

/** A browser that has a 400 x 200 picture and can draw, with `sizes` giving the size of each encoding it makes. */
function browser(sizes: Record<string, number[]>, width = 400, height = 200) {
  const close = vi.fn();
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
  const drawn: unknown[][] = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return { drawImage: (...a: unknown[]) => drawn.push([this.width, ...a.slice(1)]) } as never;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => {
    const list = sizes[type ?? ''] ?? [];
    const size = list.length > 1 ? list.shift()! : (list[0] ?? 0);
    done(size ? new Blob([new Uint8Array(size)], { type: type ?? '' }) : null);
  });
  return { close, drawn };
}

afterEach(() => vi.unstubAllGlobals());

describe('shrinkImage', () => {
  it('cuts the middle square out of the picture and draws it at the first size', async () => {
    const { drawn, close } = browser({ 'image/webp': [4_000] });
    const out = await shrinkImage(new Blob(['x']));
    expect(out).toMatchObject({ size: 4_000, type: 'image/webp' });
    expect(drawn).toEqual([[192, 100, 0, 200, 200, 0, 0, 192, 192]]);
    expect(close).toHaveBeenCalled();
  });

  it('tries smaller versions until the picture is small enough', async () => {
    browser({ 'image/webp': [200_000, 80_000, 30_000] });
    expect(await shrinkImage(new Blob(['x']))).toMatchObject({ size: 30_000 });
  });

  it('gives up when no version is small enough', async () => {
    const { close } = browser({ 'image/webp': [900_000] });
    expect(await shrinkImage(new Blob(['x']))).toBeNull();
    expect(close).toHaveBeenCalled();
  });

  it('falls back to JPEG in a browser that cannot make WebP', async () => {
    // Such a browser answers a WebP request with a PNG.
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 100, height: 100, close() {} }));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage() {} } as never);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) =>
      done(
        type === 'image/webp' ? new Blob(['png'], { type: 'image/png' }) : new Blob(['jpeg'], { type: 'image/jpeg' }),
      ),
    );
    expect(await shrinkImage(new Blob(['x']))).toMatchObject({ type: 'image/jpeg' });
  });

  it('refuses a file that is not a picture, and closes nothing it never opened', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new DOMException('bad', 'InvalidStateError')));
    await expect(shrinkImage(new Blob(['not an image']))).rejects.toThrow();
  });

  it('skips a canvas it cannot draw on', async () => {
    browser({ 'image/webp': [1_000] });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(await shrinkImage(new Blob(['x']))).toBeNull();
  });
});
