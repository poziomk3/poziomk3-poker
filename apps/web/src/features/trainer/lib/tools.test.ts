import { describe, expect, it } from 'vitest';
import { TOOLS, isOpenTool } from './tools';

describe('isOpenTool', () => {
  it('is true for a tool you can open and false for one that is only planned', () => {
    expect(isOpenTool('math')).toBe(true);
    expect(isOpenTool('equity')).toBe(true);
    expect(isOpenTool('pushfold')).toBe(true);
    expect(isOpenTool('drills')).toBe(true);
    expect(isOpenTool('ranges')).toBe(false);
    expect(isOpenTool('nope')).toBe(false);
  });
  it('lists every tool once', () => {
    const ids = TOOLS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
