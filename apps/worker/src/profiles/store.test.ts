import { beforeEach, describe, expect, it } from 'vitest';
import { sqliteD1 } from '../test/sqliteD1';
import { D1ProfileStore } from './store';

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const PHOTO = 'https://lh3.googleusercontent.com/a/abc';
let store: D1ProfileStore;
beforeEach(() => void (store = new D1ProfileStore(sqliteD1())));

const served = (id: string) => store.avatar(id);
const upload = async (st: D1ProfileStore, id: string) => {
  const a = await st.avatar(id);
  return a?.kind === 'upload' ? { type: a.type, bytes: a.bytes } : null;
};
const photo = async (st: D1ProfileStore, id: string) => {
  const a = await st.avatar(id);
  return a?.kind === 'google' ? a.url : null;
};

describe('profiles', () => {
  it('has nothing for a stranger', async () => {
    expect(await store.get('google:1')).toBeNull();
    expect(await upload(store, 'google:1')).toBeNull();
    expect(await photo(store, 'google:1')).toBeNull();
  });

  it('is created at the first sign-in, using the Google name and photo', async () => {
    const p = await store.signIn('google:1', 'Alice', PHOTO, 10);
    expect(p).toEqual({
      playerId: 'google:1',
      name: 'Alice',
      avatarMode: 'google',
      hasGooglePhoto: true,
      hasUpload: false,
      updatedAt: 10,
    });
    expect(await photo(store, 'google:1')).toBe(PHOTO);
  });

  it('shows a generated avatar when Google gave no photo', async () => {
    const p = await store.signIn('google:2', 'Bob', null, 10);
    expect(p).toMatchObject({ avatarMode: 'generated', hasGooglePhoto: false });
    expect(await photo(store, 'google:2')).toBeNull();
  });

  it('keeps the name you chose across later sign-ins, but refreshes the Google photo', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    await store.rename('google:1', 'Ace', 20);
    const again = await store.signIn('google:1', 'Alice Smith', 'https://lh3.googleusercontent.com/a/new', 30);
    expect(again.name).toBe('Ace');
    expect(await photo(store, 'google:1')).toBe('https://lh3.googleusercontent.com/a/new');
  });

  it('gives the picture a new version when Google sends a different photo, and not when it is the same one', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    expect((await served('google:1'))!.version).toBe(10);
    await store.signIn('google:1', 'Alice', PHOTO, 20);
    expect((await served('google:1'))!.version).toBe(10);
    await store.signIn('google:1', 'Alice', 'https://lh3.googleusercontent.com/a/new', 30);
    expect((await served('google:1'))!.version).toBe(30);
  });

  it('switches an account that had no photo to the Google photo when one first arrives', async () => {
    // Accounts from before profiles existed were created without a photo, and were left on a generated picture.
    await store.signIn('google:1', 'Alice', null, 10);
    expect((await store.get('google:1'))!.avatarMode).toBe('generated');
    const p = await store.signIn('google:1', 'Alice', PHOTO, 20);
    expect(p).toMatchObject({ avatarMode: 'google', hasGooglePhoto: true, updatedAt: 20 });
    expect(await photo(store, 'google:1')).toBe(PHOTO);
  });

  it('does not override a picture that was chosen: a generated one picked on purpose, or an upload', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    await store.setMode('google:1', 'generated', 20);
    expect((await store.signIn('google:1', 'Alice', PHOTO, 30)).avatarMode).toBe('generated');

    await store.signIn('google:2', 'Bob', null, 10);
    await store.saveUpload('google:2', { type: 'image/png', bytes: PNG }, 20);
    expect((await store.signIn('google:2', 'Bob', PHOTO, 30)).avatarMode).toBe('upload');
  });

  it('tells the route what to serve, and its version, in one lookup', async () => {
    expect(await served('google:1')).toBeNull();
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    expect(await served('google:1')).toEqual({ kind: 'google', version: 10, url: PHOTO });
    await store.saveUpload('google:1', { type: 'image/png', bytes: PNG }, 20);
    expect(await served('google:1')).toEqual({ kind: 'upload', version: 20, type: 'image/png', bytes: PNG });
    await store.setMode('google:1', 'generated', 30);
    expect(await served('google:1')).toBeNull();
  });

  it('renames and switches the picture mode, stamping the change', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    expect(await store.rename('google:1', 'Ace', 20)).toMatchObject({ name: 'Ace', updatedAt: 20 });
    expect(await store.setMode('google:1', 'generated', 30)).toMatchObject({ avatarMode: 'generated', updatedAt: 30 });
    expect(await photo(store, 'google:1')).toBeNull(); // not while the mode says generated
  });

  it('does nothing, and says so, for a player without a profile', async () => {
    expect(await store.rename('google:9', 'X', 1)).toBeNull();
    expect(await store.setMode('google:9', 'generated', 1)).toBeNull();
    expect(await store.saveUpload('google:9', { type: 'image/png', bytes: PNG }, 1)).toBeNull();
    expect(await store.removeUpload('google:9', 1)).toBeNull();
  });

  it('keeps an uploaded picture, switches to it, and hands back the same bytes', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    const p = await store.saveUpload('google:1', { type: 'image/png', bytes: PNG }, 20);
    expect(p).toMatchObject({ avatarMode: 'upload', hasUpload: true, updatedAt: 20 });
    expect(await upload(store, 'google:1')).toEqual({ type: 'image/png', bytes: PNG });
    expect(await photo(store, 'google:1')).toBeNull();
  });

  it('does not serve an upload while another picture is selected, but keeps it for later', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    await store.saveUpload('google:1', { type: 'image/png', bytes: PNG }, 20);
    await store.setMode('google:1', 'google', 30);
    expect(await upload(store, 'google:1')).toBeNull();
    expect((await store.get('google:1'))!.hasUpload).toBe(true);
    await store.setMode('google:1', 'upload', 40);
    expect(await upload(store, 'google:1')).not.toBeNull();
  });

  it('goes back to the Google photo when the upload is removed, or to a generated one if there is none', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    await store.saveUpload('google:1', { type: 'image/png', bytes: PNG }, 20);
    expect(await store.removeUpload('google:1', 30)).toMatchObject({ avatarMode: 'google', hasUpload: false });
    expect(await upload(store, 'google:1')).toBeNull();

    await store.signIn('google:2', 'Bob', null, 10);
    await store.saveUpload('google:2', { type: 'image/png', bytes: PNG }, 20);
    expect(await store.removeUpload('google:2', 30)).toMatchObject({ avatarMode: 'generated', hasUpload: false });
  });

  it('leaves the chosen mode alone when an upload that is not in use is removed', async () => {
    await store.signIn('google:1', 'Alice', PHOTO, 10);
    await store.saveUpload('google:1', { type: 'image/png', bytes: PNG }, 20);
    await store.setMode('google:1', 'generated', 30);
    expect(await store.removeUpload('google:1', 40)).toMatchObject({ avatarMode: 'generated', hasUpload: false });
  });
});
