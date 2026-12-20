import { describe, expect, it } from 'vitest';
import { avatarUrl } from './avatarUrl';

describe('avatarUrl', () => {
  it('points Google players at their saved picture, with the id escaped', () => {
    expect(avatarUrl('google:42')).toBe('/api/avatar/google%3A42');
    expect(avatarUrl('google:a/b?c')).toBe('/api/avatar/google%3Aa%2Fb%3Fc');
  });

  it('adds a version when there is one, to get past a cached picture', () => {
    expect(avatarUrl('google:42', 1700000000000)).toBe('/api/avatar/google%3A42?v=1700000000000');
  });

  it('has none for guests, who get a generated picture instead', () => {
    expect(avatarUrl('guest:abc')).toBeNull();
    expect(avatarUrl('')).toBeNull();
  });
});
