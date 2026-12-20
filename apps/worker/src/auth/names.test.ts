import { describe, expect, it } from 'vitest';
import { cleanName } from './names';

describe('cleanName', () => {
  it('trims and limits a name to 20 characters', () => {
    expect(cleanName('  Alice  ')).toBe('Alice');
    expect(cleanName('x'.repeat(50))).toHaveLength(20);
  });
  it('treats anything that is not a string as empty', () => {
    expect(cleanName(undefined)).toBe('');
    expect(cleanName(42)).toBe('');
    expect(cleanName({ name: 'x' })).toBe('');
  });
});
