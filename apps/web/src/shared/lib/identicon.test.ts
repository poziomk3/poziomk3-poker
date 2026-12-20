import { describe, expect, it } from 'vitest';
import { identicon, identiconCells } from './identicon';

describe('identicon', () => {
  it('is the same picture for the same text, every time', () => {
    expect(identicon('guest:abc')).toBe(identicon('guest:abc'));
    expect(identiconCells('guest:abc')).toEqual(identiconCells('guest:abc'));
  });

  it('is a different picture for different text', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => identicon(`guest:${i}`)));
    expect(seen.size).toBe(40);
  });

  it('is a 5 x 5 pattern that is mirrored left to right', () => {
    for (const seed of ['a', 'guest:1', 'google:42', 'Zed']) {
      const cells = identiconCells(seed);
      expect(cells).toHaveLength(5);
      for (const row of cells) {
        expect(row).toHaveLength(5);
        expect(row).toEqual([...row].reverse());
      }
    }
  });

  it('is never blank', () => {
    for (let i = 0; i < 500; i++) expect(identiconCells(`seed-${i}`).some((r) => r.some(Boolean))).toBe(true);
  });

  it('is a valid SVG image address that needs no network and carries no scripts', () => {
    const url = identicon('guest:abc');
    expect(url.startsWith('data:image/svg+xml,')).toBe(true);
    const svg = decodeURIComponent(url.slice('data:image/svg+xml,'.length));
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain('<rect');
    expect(svg).not.toMatch(/<script|onload|href=/i);
    expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror')).toBeNull();
  });

  it('works for any text, including accents and emoji', () => {
    expect(() => identicon('Żółć 🃏')).not.toThrow();
    expect(identicon('')).toContain('data:image/svg+xml');
  });
});
