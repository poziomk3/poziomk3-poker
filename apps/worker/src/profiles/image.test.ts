import { describe, expect, it } from 'vitest';
import { cleanGooglePicture, fromBase64, sniffImage, toBase64 } from './image';

const bytes = (...b: number[]) => Uint8Array.from(b);

describe('sniffImage', () => {
  it('recognises PNG, JPEG and WebP by their first bytes', () => {
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe('image/png');
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0, 0))).toBe('image/jpeg');
    const webp = new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ');
    expect(sniffImage(webp)).toBe('image/webp');
  });

  it('refuses SVG, HTML, scripts, GIF and empty data, whatever they claim to be', () => {
    for (const text of ['<svg xmlns="http://www.w3.org/2000/svg"/>', '<html><script>alert(1)</script>', 'GIF89a', '']) {
      expect(sniffImage(new TextEncoder().encode(text)), text).toBeNull();
    }
  });

  it('refuses a RIFF file that is not WebP (a WAV, say)', () => {
    expect(sniffImage(new TextEncoder().encode('RIFF\0\0\0\0WAVEfmt '))).toBeNull();
  });
});

describe('base64 helpers', () => {
  it('round-trips bytes, including large ones', () => {
    const big = Uint8Array.from({ length: 70_000 }, (_, i) => i % 256);
    expect(fromBase64(toBase64(big))).toEqual(big);
  });
});

describe('cleanGooglePicture', () => {
  it('keeps https pictures from Google and nothing else', () => {
    expect(cleanGooglePicture('https://lh3.googleusercontent.com/a/abc=s96-c')).toBe(
      'https://lh3.googleusercontent.com/a/abc=s96-c',
    );
    for (const bad of [
      'http://lh3.googleusercontent.com/a',
      'https://evil.example/googleusercontent.com',
      'https://googleusercontent.com.evil.example/a',
      'javascript:alert(1)',
      'not a url',
      42,
      undefined,
      `https://lh3.googleusercontent.com/${'a'.repeat(600)}`,
    ]) {
      expect(cleanGooglePicture(bad), String(bad)).toBeNull();
    }
  });
});
