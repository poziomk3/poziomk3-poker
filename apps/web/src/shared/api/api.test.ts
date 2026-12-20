import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TableSettings } from '@poker/table';
import {
  createTable,
  getMe,
  getProfile,
  googleLoginUrl,
  guestLogin,
  logout,
  removeAvatar,
  tableExists,
  updateProfile,
  uploadAvatar,
} from './api';

const fetchMock = vi.fn();
const reply = (status: number, body: unknown = {}) => fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
const lastCall = () => fetchMock.mock.calls.at(-1) as [string, RequestInit | undefined];

beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('sessions', () => {
  it('getMe returns the signed-in user, or null when signed out or the call fails', async () => {
    reply(200, { user: { id: 'google:1', name: 'A', kind: 'google' } });
    expect(await getMe()).toEqual({ id: 'google:1', name: 'A', kind: 'google' });
    reply(200, { user: null });
    expect(await getMe()).toBeNull();
    reply(500);
    expect(await getMe()).toBeNull();
  });

  it('guestLogin posts the name and returns the guest', async () => {
    reply(200, { user: { id: 'guest:z', name: 'Zed', kind: 'guest' } });
    expect(await guestLogin('Zed')).toEqual({ id: 'guest:z', name: 'Zed', kind: 'guest' });
    const [url, init] = lastCall();
    expect(url).toBe('/api/guest');
    expect(init).toMatchObject({ method: 'POST', body: JSON.stringify({ name: 'Zed' }) });
  });

  it("guestLogin shows the server's reason, or a plain one when there is none", async () => {
    reply(400, { error: 'Name is too long' });
    await expect(guestLogin('x'.repeat(99))).rejects.toThrow('Name is too long');
    fetchMock.mockResolvedValueOnce(new Response('oops', { status: 502 }));
    await expect(guestLogin('x')).rejects.toMatchObject({ code: 'guest', message: '' });
  });

  it('logout posts to the logout address', async () => {
    reply(200);
    await logout();
    expect(lastCall()).toEqual(['/api/logout', { method: 'POST' }]);
  });

  it('builds the Google sign-in address with the page to come back to, escaped', () => {
    expect(googleLoginUrl('/t/ABC')).toBe('/api/auth/google?next=%2Ft%2FABC');
    expect(googleLoginUrl('/a?b=1&c=2')).toBe('/api/auth/google?next=%2Fa%3Fb%3D1%26c%3D2');
  });
});

describe('tables', () => {
  const settings = { maxSeats: 6 } as unknown as TableSettings;

  it('createTable sends the settings and returns the new table id', async () => {
    reply(200, { id: 'ABCD' });
    expect(await createTable(settings)).toBe('ABCD');
    const [url, init] = lastCall();
    expect(url).toBe('/api/tables');
    expect(init).toMatchObject({ method: 'POST', body: JSON.stringify(settings) });
  });

  it('createTable explains a refusal, or a response without an id', async () => {
    reply(403, { error: 'Sign in with Google to create a table' });
    await expect(createTable(settings)).rejects.toThrow('Sign in with Google to create a table');
    reply(200, {});
    await expect(createTable(settings)).rejects.toMatchObject({ code: 'createTable', message: '' });
  });

  it('tableExists asks about the id, escaped, and is true only for a found table', async () => {
    reply(200);
    expect(await tableExists('A/B')).toBe(true);
    expect(lastCall()[0]).toBe('/api/tables/A%2FB');
    reply(404);
    expect(await tableExists('NOPE')).toBe(false);
  });
});

describe('profile', () => {
  const profile = { name: 'Ace', avatarMode: 'generated', hasGooglePhoto: false, hasUpload: false, updatedAt: 1 };

  it('getProfile returns whether profiles are on, and the profile', async () => {
    reply(200, { enabled: true, profile });
    expect(await getProfile()).toEqual({ enabled: true, profile });
    reply(200, { enabled: false, profile: null });
    expect(await getProfile()).toEqual({ enabled: false, profile: null });
  });

  it("getProfile fails with the server's reason, or a default", async () => {
    reply(401, { error: 'Not signed in' });
    await expect(getProfile()).rejects.toThrow('Not signed in');
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(getProfile()).rejects.toMatchObject({ code: 'loadProfile', message: '' });
  });

  it('updateProfile sends only the change with PUT and returns the saved profile', async () => {
    reply(200, { profile });
    expect(await updateProfile({ avatarMode: 'google' })).toEqual(profile);
    const [url, init] = lastCall();
    expect(url).toBe('/api/profile');
    expect(init).toMatchObject({ method: 'PUT', body: JSON.stringify({ avatarMode: 'google' }) });
    reply(400, { error: 'Name required' });
    await expect(updateProfile({ name: '' })).rejects.toThrow('Name required');
  });

  it('uploadAvatar sends the picture bytes as they are', async () => {
    reply(200, { profile });
    const picture = new Blob(['x'], { type: 'image/webp' });
    expect(await uploadAvatar(picture)).toEqual(profile);
    const [url, init] = lastCall();
    expect(url).toBe('/api/profile/avatar');
    expect(init).toMatchObject({ method: 'PUT', body: picture });
    reply(413, { error: 'Picture too big' });
    await expect(uploadAvatar(picture)).rejects.toThrow('Picture too big');
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(uploadAvatar(picture)).rejects.toMatchObject({ code: 'upload', message: '' });
  });

  it('removeAvatar deletes the saved picture and returns the profile', async () => {
    reply(200, { profile });
    expect(await removeAvatar()).toEqual(profile);
    expect(lastCall()).toEqual(['/api/profile/avatar', { method: 'DELETE' }]);
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));
    await expect(removeAvatar()).rejects.toMatchObject({ code: 'removePicture', message: '' });
  });
});
