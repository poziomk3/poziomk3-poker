/** Google OAuth (authorization code flow), written by hand to avoid an auth library. */

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleProfile {
  sub: string;
  name?: string;
  picture?: string;
}

export function googleAuthUrl(config: Pick<GoogleConfig, 'clientId' | 'redirectUri'>, state: string): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid profile',
    state,
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

/** Trades the authorization code for the user's profile, or null if Google refuses at any step. */
export async function fetchGoogleProfile(
  code: string,
  config: GoogleConfig,
  fetchFn: typeof fetch = fetch,
): Promise<GoogleProfile | null> {
  const tokenRes = await fetchFn('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return null;
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) return null;
  const infoRes = await fetchFn('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!infoRes.ok) return null;
  const info = (await infoRes.json()) as GoogleProfile;
  return info.sub ? info : null;
}

/** Only same-site paths may be used as the post-login redirect (no open redirects). */
export function safeNext(next: string | undefined | null): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\')
    ? next
    : '/';
}
