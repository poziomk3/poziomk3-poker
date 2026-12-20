import type { Env } from '../env';

export interface TableCall {
  id: string;
  url: string;
  method: string;
  body: string | null;
  headers: Headers;
}

/** A stand-in for the TABLES Durable Object namespace: records every call and answers via `respond`. */
export function fakeTables(respond: (call: TableCall) => Response | Promise<Response> = () => new Response('ok')) {
  const calls: TableCall[] = [];
  const binding = {
    idFromName: (name: string) => name,
    get: (id: string) => ({
      fetch: async (input: string | Request, init?: RequestInit) => {
        const req = typeof input === 'string' ? new Request(input, init) : input;
        const call: TableCall = {
          id,
          url: req.url,
          method: req.method,
          body: req.body ? await req.text() : null,
          headers: req.headers,
        };
        calls.push(call);
        return respond(call);
      },
    }),
  } as unknown as Env['TABLES'];
  return { calls, binding };
}

export const SECRET = 'test-secret';

export function makeEnv(over: Partial<Env> = {}): Env {
  return {
    TABLES: fakeTables().binding,
    ASSETS: {} as Fetcher,
    SESSION_SECRET: SECRET,
    GOOGLE_CLIENT_ID: '',
    GOOGLE_CLIENT_SECRET: '',
    ...over,
  };
}

/** `name=value` pairs from a response's Set-Cookie headers, ready to send back as a Cookie header. */
export function cookiesFrom(res: Response): string {
  // Node's Headers has getSetCookie(); the Workers typings do not know it yet.
  const setCookies = (res.headers as Headers & { getSetCookie(): string[] }).getSetCookie();
  return setCookies
    .map((c) => c.split(';')[0]!)
    .filter((c) => !/=$/.test(c))
    .join('; ');
}
