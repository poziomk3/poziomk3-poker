import { describe, expect, it } from 'vitest';
import { hasFooter, matchRoute } from './routes';

describe('matchRoute', () => {
  it('knows the home and account pages, with or without a trailing slash', () => {
    expect(matchRoute('/')).toEqual({ page: 'home' });
    expect(matchRoute('/account')).toEqual({ page: 'account' });
    expect(matchRoute('/account/')).toEqual({ page: 'account' });
  });

  it('reads the table code and upper-cases it', () => {
    expect(matchRoute('/t/9nkk3p')).toEqual({ page: 'table', id: '9NKK3P' });
    expect(matchRoute('/t/9NKK3P/')).toEqual({ page: 'table', id: '9NKK3P' });
  });

  it('sends everything else to the not-found page', () => {
    for (const path of ['/nope', '/t/', '/t/ABC', '/t/ABCDEFG', '/t/ABC-23', '/account/edit', '/t/9NKK3P/x']) {
      expect(matchRoute(path)).toEqual({ page: 'not-found' });
    }
  });
});

describe('hasFooter', () => {
  it('leaves the footer off tables only', () => {
    expect(hasFooter({ page: 'table', id: 'ABCDEF' })).toBe(false);
    expect(hasFooter({ page: 'home' })).toBe(true);
    expect(hasFooter({ page: 'account' })).toBe(true);
    expect(hasFooter({ page: 'not-found' })).toBe(true);
  });
});

describe('trainer routes', () => {
  it('knows the trainer hub and its open tools', () => {
    expect(matchRoute('/trainer')).toEqual({ page: 'trainer', tool: null });
    expect(matchRoute('/trainer/')).toEqual({ page: 'trainer', tool: null });
    expect(matchRoute('/trainer/math')).toEqual({ page: 'trainer', tool: 'math' });
    expect(matchRoute('/trainer/equity')).toEqual({ page: 'trainer', tool: 'equity' });
    expect(matchRoute('/trainer/pushfold')).toEqual({ page: 'trainer', tool: 'pushfold' });
    expect(matchRoute('/trainer/drills')).toEqual({ page: 'trainer', tool: 'drills' });
    expect(matchRoute('/trainer/ranges')).toEqual({ page: 'trainer', tool: 'ranges' });
  });

  it('sends tools that are only planned, or do not exist, to not-found', () => {
    for (const path of ['/trainer/import', '/trainer/nope', '/trainer/math/x', '/trainers']) {
      expect(matchRoute(path)).toEqual({ page: 'not-found' });
    }
  });

  it('keeps the footer on trainer pages', () => {
    expect(hasFooter({ page: 'trainer', tool: null })).toBe(true);
  });
});
