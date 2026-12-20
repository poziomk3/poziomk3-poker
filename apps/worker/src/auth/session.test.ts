import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Session, randomId, sign, tableCode, verify } from './session';

const SECRET = 'test-secret';
const session: Session = { id: 'google:1', name: 'Alice', kind: 'google' };

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('signed tokens', () => {
  it('round-trips a payload', async () => {
    const token = await sign(session, SECRET, 60_000);
    expect(await verify<Session>(token, SECRET)).toMatchObject(session);
  });

  it('rejects a token signed with another secret', async () => {
    const token = await sign(session, SECRET, 60_000);
    expect(await verify(token, 'other-secret')).toBeNull();
  });

  it('rejects a tampered payload', async () => {
    const [, sig] = (await sign(session, SECRET, 60_000)).split('.');
    const forged = btoa(JSON.stringify({ ...session, id: 'google:admin', exp: Date.now() + 60_000 }));
    expect(await verify(`${forged}.${sig}`, SECRET)).toBeNull();
  });

  it('rejects an expired token', async () => {
    const token = await sign(session, SECRET, 1000);
    vi.advanceTimersByTime(1001);
    expect(await verify(token, SECRET)).toBeNull();
  });

  it('accepts a token until the moment it expires', async () => {
    const token = await sign(session, SECRET, 1000);
    vi.advanceTimersByTime(999);
    expect(await verify(token, SECRET)).not.toBeNull();
  });

  it.each([undefined, '', 'nodot', '.', 'a.', '.b', 'not base64!.also not', 'a.b.c'])(
    'rejects malformed token %j',
    async (token) => {
      expect(await verify(token, SECRET)).toBeNull();
    },
  );
});

describe('ids', () => {
  it('makes distinct url-safe random ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => randomId()));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('makes 6-character table codes without look-alike characters', () => {
    for (let i = 0; i < 200; i++) expect(tableCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  });
});
