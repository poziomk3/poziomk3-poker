import { describe, expect, it } from 'vitest';
import { avatarColor } from './avatarColor';

describe('avatarColor', () => {
  it('is stable for a name and an hsl colour', () => {
    expect(avatarColor('Alice')).toBe(avatarColor('Alice'));
    expect(avatarColor('Alice')).toMatch(/^hsl\(\d{1,3} 55% 42%\)$/);
  });
  it('gives different names different colours', () => {
    expect(avatarColor('Alice')).not.toBe(avatarColor('Bob'));
  });
});
