import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Profile, User } from '@/shared/api';
import { Account } from './Account';

const api = vi.hoisted(() => ({
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  uploadAvatar: vi.fn(),
  removeAvatar: vi.fn(),
  guestLogin: vi.fn(),
  googleLoginUrl: (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`,
}));
vi.mock('@/shared/api', () => api);
const shrink = vi.hoisted(() => ({ shrinkImage: vi.fn() }));
vi.mock('../hooks/shrinkImage', () => shrink);

const google: User = { id: 'google:1', name: 'Alice', kind: 'google' };
const guest: User = { id: 'guest:z', name: 'Zed', kind: 'guest' };
const profile = (over: Partial<Profile> = {}): Profile => ({
  name: 'Alice',
  avatarMode: 'generated',
  hasGooglePhoto: true,
  hasUpload: false,
  updatedAt: 100,
  ...over,
});

const open = async (user: User | null, onUser = vi.fn()) => {
  render(<Account user={user} onUser={onUser} />);
  return onUser;
};
const picture = () => screen.getByRole('group', { name: 'Picture' });

beforeEach(() => {
  vi.clearAllMocks();
  api.getProfile.mockResolvedValue({ enabled: true, profile: profile() });
});

describe('signed out', () => {
  it('asks you to sign in, and brings you back here afterwards', async () => {
    await open(null);
    expect(screen.getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?next=%2Faccount',
    );
    expect(api.getProfile).not.toHaveBeenCalled();
  });
});

describe('a guest', () => {
  it('can rename themselves, but has no saved picture to choose', async () => {
    api.guestLogin.mockResolvedValue({ ...guest, name: 'Zedd' });
    const onUser = await open({ ...guest, avatarVersion: 5 });
    expect(await screen.findByLabelText(/Display name/)).toHaveValue('Zed');
    expect(screen.queryByRole('group', { name: 'Picture' })).not.toBeInTheDocument();
    expect(screen.getByText(/playing as a guest/)).toBeInTheDocument();
    expect(api.getProfile).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText(/Display name/));
    await userEvent.type(screen.getByLabelText(/Display name/), 'Zedd');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(api.guestLogin).toHaveBeenCalledWith('Zedd');
    expect(onUser).toHaveBeenCalledWith({ ...guest, name: 'Zedd', avatarVersion: 5 });
    expect(await screen.findByRole('status')).toHaveTextContent('Name saved.');
  });

  it('is offered Google sign-in to keep a profile', async () => {
    await open(guest);
    expect(await screen.findByRole('link', { name: 'Sign in with Google' })).toHaveAttribute(
      'href',
      '/api/auth/google?next=%2Faccount',
    );
  });
});

describe('a Google player', () => {
  it('sees their saved profile with the current picture selected', async () => {
    api.getProfile.mockResolvedValue({ enabled: true, profile: profile({ avatarMode: 'google' }) });
    await open(google);
    expect(await screen.findByRole('radio', { name: /Google photo/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Generated/ })).not.toBeChecked();
    expect(screen.getByText('Google account')).toBeInTheDocument();
  });

  it('can only pick pictures that exist', async () => {
    api.getProfile.mockResolvedValue({ enabled: true, profile: profile({ hasGooglePhoto: false }) });
    await open(google);
    await screen.findByRole('radio', { name: /Generated/ });
    expect(screen.getByRole('radio', { name: /Google photo/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Your own picture/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Generated/ })).toBeEnabled();
  });

  it('saves a new name and shows it everywhere, with a new picture version', async () => {
    api.updateProfile.mockResolvedValue(profile({ name: 'Ace', updatedAt: 200 }));
    const onUser = await open(google);
    const input = await screen.findByLabelText(/Display name/);
    await userEvent.clear(input);
    await userEvent.type(input, 'Ace');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(api.updateProfile).toHaveBeenCalledWith({ name: 'Ace' });
    expect(onUser).toHaveBeenCalledWith({ ...google, name: 'Ace', avatarVersion: 200 });
    expect(await screen.findByRole('status')).toHaveTextContent('Name saved.');
  });

  it('cannot save an unchanged or blank name', async () => {
    await open(google);
    const save = await screen.findByRole('button', { name: 'Save name' });
    expect(save).toBeDisabled();
    await userEvent.clear(screen.getByLabelText(/Display name/));
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Display name/), '   ');
    expect(save).toBeDisabled();
  });

  it('switches to another picture', async () => {
    api.updateProfile.mockResolvedValue(profile({ avatarMode: 'google', updatedAt: 300 }));
    const onUser = await open(google);
    await userEvent.click(await screen.findByRole('radio', { name: /Google photo/ }));
    expect(api.updateProfile).toHaveBeenCalledWith({ avatarMode: 'google' });
    await waitFor(() => expect(onUser).toHaveBeenCalledWith({ ...google, name: 'Alice', avatarVersion: 300 }));
    expect(screen.getByRole('radio', { name: /Google photo/ })).toBeChecked();
  });

  it('shrinks an uploaded picture in the browser before sending it', async () => {
    const small = new Blob(['x'], { type: 'image/webp' });
    shrink.shrinkImage.mockResolvedValue(small);
    api.uploadAvatar.mockResolvedValue(profile({ avatarMode: 'upload', hasUpload: true, updatedAt: 400 }));
    const onUser = await open(google);
    await screen.findByRole('radio', { name: /Generated/ });
    const file = new File(['big photo'], 'me.jpg', { type: 'image/jpeg' });
    await userEvent.upload(document.querySelector('input[type=file]')!, file);
    expect(shrink.shrinkImage).toHaveBeenCalledWith(file);
    expect(api.uploadAvatar).toHaveBeenCalledWith(small);
    expect(onUser).toHaveBeenCalledWith(expect.objectContaining({ avatarVersion: 400 }));
    expect(await screen.findByRole('status')).toHaveTextContent('Picture saved.');
    expect(screen.getByRole('radio', { name: /Your own picture/ })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Upload a different picture' })).toBeInTheDocument();
  });

  it('explains when a file is not a picture, cannot be read or cannot be shrunk, and sends nothing', async () => {
    await open(google);
    await screen.findByRole('radio', { name: /Generated/ });
    const input = () => document.querySelector('input[type=file]') as HTMLInputElement;

    await userEvent.upload(input(), new File(['text'], 'a.txt', { type: 'text/plain' }), { applyAccept: false });
    expect(await screen.findByRole('status')).toHaveTextContent('Choose a picture file.');

    shrink.shrinkImage.mockRejectedValueOnce(new Error('bad'));
    await userEvent.upload(input(), new File(['x'], 'a.png', { type: 'image/png' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/could not read/));

    shrink.shrinkImage.mockResolvedValueOnce(null);
    await userEvent.upload(input(), new File(['x'], 'b.png', { type: 'image/png' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/too detailed/));
    expect(api.uploadAvatar).not.toHaveBeenCalled();
  });

  it('removes an uploaded picture', async () => {
    api.getProfile.mockResolvedValue({ enabled: true, profile: profile({ avatarMode: 'upload', hasUpload: true }) });
    api.removeAvatar.mockResolvedValue(profile({ avatarMode: 'google', hasUpload: false, updatedAt: 500 }));
    await open(google);
    await userEvent.click(await screen.findByRole('button', { name: 'Remove my picture' }));
    expect(api.removeAvatar).toHaveBeenCalled();
    expect(await screen.findByRole('status')).toHaveTextContent('Picture removed.');
    expect(screen.queryByRole('button', { name: 'Remove my picture' })).not.toBeInTheDocument();
  });

  it("shows the server's reason when saving fails, and keeps what was there", async () => {
    api.updateProfile.mockRejectedValue(new Error('name required'));
    const onUser = await open(google);
    await userEvent.type(await screen.findByLabelText(/Display name/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }));
    expect(await screen.findByRole('status')).toHaveTextContent('name required');
    expect(onUser).not.toHaveBeenCalled();
    expect(picture()).toBeInTheDocument();
  });

  it('says so when the profile cannot be loaded', async () => {
    api.getProfile.mockRejectedValue(new Error('Could not load your profile'));
    await open(google);
    expect(await screen.findByText('Could not load your profile')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Display name/)).not.toBeInTheDocument();
  });

  it('is told plainly when this server keeps no profiles', async () => {
    api.getProfile.mockResolvedValue({ enabled: false, profile: null });
    await open(google);
    expect(await screen.findByText(/not switched on for this server/)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Picture' })).not.toBeInTheDocument();
  });
});
