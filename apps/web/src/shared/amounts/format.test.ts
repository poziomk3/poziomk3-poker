import { describe, expect, it } from 'vitest';
import { fromBlinds, parseMode, toBlinds } from './format';

describe('toBlinds', () => {
  it('divides by the big blind and keeps one decimal', () => {
    expect(toBlinds(1000, 100)).toBe(10);
    expect(toBlinds(250, 100)).toBe(2.5);
    expect(toBlinds(125, 100)).toBe(1.3);
    expect(toBlinds(0, 100)).toBe(0);
  });
  it('keeps chips when there is no big blind to divide by', () => {
    expect(toBlinds(40, 0)).toBe(40);
  });
});

describe('fromBlinds', () => {
  it('turns typed big blinds into whole chips', () => {
    expect(fromBlinds(2.5, 100)).toBe(250);
    expect(fromBlinds(3, 50)).toBe(150);
    expect(fromBlinds(0.33, 100)).toBe(33);
  });
  it('never goes below zero', () => {
    expect(fromBlinds(-2, 100)).toBe(0);
  });
});

describe('parseMode', () => {
  it('knows big blinds and falls back to chips', () => {
    expect(parseMode('bb')).toBe('bb');
    expect(parseMode('chips')).toBe('chips');
    expect(parseMode(null)).toBe('chips');
    expect(parseMode('nonsense')).toBe('chips');
  });
});
