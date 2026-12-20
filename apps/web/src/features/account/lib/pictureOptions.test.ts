import { describe, expect, it } from 'vitest';
import { pictureOptions } from './pictureOptions';

const ready = (opts: ReturnType<typeof pictureOptions>) => opts.filter((o) => o.available).map((o) => o.mode);

describe('pictureOptions', () => {
  it('always offers the generated picture, and only the others once they exist', () => {
    expect(ready(pictureOptions({ hasGooglePhoto: false, hasUpload: false }))).toEqual(['generated']);
    expect(ready(pictureOptions({ hasGooglePhoto: true, hasUpload: false }))).toEqual(['google', 'generated']);
    expect(ready(pictureOptions({ hasGooglePhoto: true, hasUpload: true }))).toEqual(['google', 'upload', 'generated']);
  });

  it('lists all three, in the same order, so the page does not jump around', () => {
    expect(pictureOptions({ hasGooglePhoto: false, hasUpload: false }).map((o) => o.mode)).toEqual([
      'google',
      'upload',
      'generated',
    ]);
  });

  it('says why one is not ready', () => {
    const [google, upload] = pictureOptions({ hasGooglePhoto: false, hasUpload: false });
    expect(google!.hint).toMatch(/did not give/);
    expect(upload!.hint).toMatch(/Upload one/);
  });
});
