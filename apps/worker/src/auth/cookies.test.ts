import { describe, expect, it } from 'vitest';
import { cookieOptions } from './cookies';

describe('cookieOptions', () => {
  it('is HttpOnly and Lax, scoped to the whole site', () => {
    expect(cookieOptions('https://p3.example/api/me', 60_000)).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: 60,
    });
  });
  it('is Secure over https only, so local http development still works', () => {
    expect(cookieOptions('https://p3.example/x', 1000).secure).toBe(true);
    expect(cookieOptions('http://localhost:8787/x', 1000).secure).toBe(false);
  });
});
