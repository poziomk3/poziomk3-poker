# Technologies

## Decisions (revised 2026-12-19 after deployment research)

| Concern | Choice | Status |
|---|---|---|
| Language | TypeScript on client and server | Decided |
| Frontend | Vite + React SPA, served as Workers static assets (replaces Next.js, see below) | Decided |
| API / auth | Small Hono Worker; Google OAuth via a light library (e.g. Arctic) + signed-cookie sessions; guests get an anonymous signed token | Proposed |
| Hosting | All Cloudflare (single vendor, free tier) | Decided |
| Live tables | One Durable Object per table (authoritative state, WebSockets, Hibernation API) | Decided |
| Poker engine | Pure TypeScript package `packages/engine` shared by tables, review, trainer, tests | Decided (implemented: cards, evaluator, pots, hand state machine) |
| Database | Cloudflare D1 (SQLite) for accounts; trainer progress later. Table play needs none. | Proposed |
| CI/CD | GitHub Actions: typecheck + tests on every push/PR (done); `wrangler deploy` job on main once the Worker exists | In progress |
| Styling | Tailwind CSS | Open |
| Monorepo | npm workspaces (`packages/*`, `apps/*`) | Decided |

### Why Vite SPA + Hono instead of Next.js
- The Workers Free plan caps a Worker at 3 MiB compressed and 10 ms CPU per request. Next.js through OpenNext (pre-1.0 adapter) plus an auth library is the most likely thing to blow that budget; a Vite SPA is static assets and the API Worker stays tiny.
- An interactive game UI gains little from server rendering. Public theory pages for the trainer can be prerendered later if SEO matters.
- If SSR is wanted later, the engine and API are framework-independent, so a Next.js/Remix front end can replace the SPA without touching them.

## Layout
- `packages/engine` - cards, shuffle (CSPRNG, injectable RNG), hand evaluator, side pots, hand state machine with per-player visible events.
- `apps/web` - Vite + React SPA (planned).
- `apps/worker` - Hono API + table Durable Object (planned).

## Risks to check early
- Worker bundle must stay under 3 MiB compressed on the free plan; keep the API Worker dependency-light.
- Durable Object turn timers: use the alarm API, not `setTimeout`; timers and pending promises keep an object awake and billed.
- Durable Objects free-tier quotas (100k requests/day, 13,000 GB-s/day): rely on the Hibernation API and measure with a real table.
- Free Durable Objects are SQLite-backed only (fine for our use).

## Realtime options considered
1. Cloudflare Durable Objects - chosen.
2. Node WebSocket server on Fly.io/Render (~$2-5/month) - fallback if Durable Objects prove awkward.
3. Managed realtime (Ably, Pusher, Supabase) - rejected: poor fit for hidden-card authority.

## GTO trainer data (later)
Precomputed strategies shipped as static JSON, loaded client-side.
