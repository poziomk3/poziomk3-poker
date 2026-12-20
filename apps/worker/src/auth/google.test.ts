import { describe, expect, it, vi } from 'vitest';
import { fetchGoogleProfile, googleAuthUrl, safeNext } from './google';

const config = { clientId: 'id.apps', clientSecret: 'shh', redirectUri: 'https://p3.example/api/auth/google/callback' };

describe('googleAuthUrl', () => {
  it('asks Google for a code with our client, redirect and state', () => {
    const url = new URL(googleAuthUrl(config, 'st4te'));
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'id.apps',
      redirect_uri: config.redirectUri,
      response_type: 'code',
      state: 'st4te',
      scope: 'openid profile',
    });
  });
});

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/')).toBe('/');
    expect(safeNext('/t/ABC123')).toBe('/t/ABC123');
    expect(safeNext('/t/ABC123?x=1')).toBe('/t/ABC123?x=1');
  });

  it.each([
    '//evil.example',
    'https://evil.example',
    'http://evil.example/x',
    '/\\evil.example',
    'javascript:alert(1)',
    '',
    undefined,
    null,
  ])('refuses %j and goes home instead', (next) => {
    expect(safeNext(next)).toBe('/');
  });
});

describe('fetchGoogleProfile', () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it('exchanges the code and reads the profile', async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('token') ? json({ access_token: 'tok' }) : json({ sub: '123', name: 'Alice' }),
    );
    expect(await fetchGoogleProfile('the-code', config, fetchFn as typeof fetch)).toEqual({
      sub: '123',
      name: 'Alice',
    });

    const [tokenUrl, tokenInit] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(tokenUrl).toBe('https://oauth2.googleapis.com/token');
    const form = tokenInit.body as URLSearchParams;
    expect(form.get('code')).toBe('the-code');
    expect(form.get('client_secret')).toBe('shh');
    expect(form.get('grant_type')).toBe('authorization_code');
    const [, infoInit] = fetchFn.mock.calls[1] as unknown as [string, RequestInit];
    expect(infoInit.headers).toEqual({ Authorization: 'Bearer tok' });
  });

  it('gives up when Google rejects the code', async () => {
    const fetchFn = vi.fn(async () => json({ error: 'invalid_grant' }, 400));
    expect(await fetchGoogleProfile('bad', config, fetchFn as typeof fetch)).toBeNull();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('gives up when there is no access token', async () => {
    expect(await fetchGoogleProfile('c', config, (async () => json({})) as typeof fetch)).toBeNull();
  });

  it('gives up when the profile request fails or has no subject', async () => {
    const failing = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('token') ? json({ access_token: 't' }) : json({}, 401),
    );
    expect(await fetchGoogleProfile('c', config, failing as typeof fetch)).toBeNull();
    const noSub = vi.fn(async (url: string | URL | Request) =>
      String(url).includes('token') ? json({ access_token: 't' }) : json({ name: 'x' }),
    );
    expect(await fetchGoogleProfile('c', config, noSub as typeof fetch)).toBeNull();
  });
});
