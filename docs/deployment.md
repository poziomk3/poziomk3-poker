# Deployment

Goal: free or almost free. Pricing/free-tier terms change; **verify before committing**.

| Part | Candidate hosts | Notes |
|---|---|---|
| Next.js app | Vercel Hobby, Cloudflare Pages/Workers, Netlify | Vercel Hobby is non-commercial only |
| Realtime table service | Cloudflare Workers + Durable Objects, Fly.io, Render | Must support persistent WebSockets |
| Database (if needed) | Neon, Supabase, Cloudflare D1 | Free tiers pause/limit storage |
| Static GTO data | Same host as app (static assets) / CDN | |

## Constraints to check
- WebSocket support and idle timeouts on the free tier.
- Cold starts / sleeping instances (a table should not drop mid-hand).
- Google OAuth redirect URIs per environment (local, preview, prod).
- Secrets via host env vars; never committed.

## Decided
- Single vendor: all Cloudflare (Workers + Durable Objects + D1). CI/CD via GitHub Actions running tests, then `wrangler deploy`. Cloudflare's own Workers Builds is an alternative (free: 3,000 build minutes/month, 1 concurrent build, 20-minute timeout; [limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)) but does not replace running tests.

## Open
- Custom domain.

## Verified notes (checked 2026-12-19 via web search; re-check before committing)

- **Cloudflare Durable Objects**: usable on the Workers Free plan (since Apr 2025), SQLite-backed objects only. Free quotas: 100k requests/day, 13,000 GB-s/day duration, 5 GB SQL storage; operations fail once a daily quota is exceeded (reset 00:00 UTC). Outgoing WebSocket messages are free; incoming messages are billed at a 20:1 ratio; duration is billed while a WebSocket is accepted, but idle objects using the **Hibernation API** are not billed for duration. No free-tier cap on concurrent WebSockets found. Sources: [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing), [free-tier changelog](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier), [limits](https://developers.cloudflare.com/durable-objects/platform/limits).
- **Vercel Hobby**: free but restricted to non-commercial personal use; a Hobby team exceeding limits can be paused. Fine for a friends-only hobby app, not if we monetize. Sources: [Hobby plan](https://vercel.com/docs/plans/hobby), [fair use](https://vercel.com/docs/limits/fair-use-guidelines).
- **Fly.io**: sources conflict on whether a free plan exists (a changelog "Introducing the free plan" appears, terms unread; other sources say no free tier). A shared-cpu-1x 256 MB machine is roughly $2/month, plus volumes ($0.15/GB) and dedicated IPv4 ($2/month). Treat as ~$2-5/month, not free. Source: [fly.io/pricing](https://fly.io/pricing).
- **Neon Postgres Free**: scales to zero when idle; roughly 100 CU-hours/month and 1 GB storage per project (older posts say 512 MB). **Supabase Free**: ~0.5 GB database, projects pause after 7 days of inactivity. Sources: [Neon vs Supabase](https://neon.com/guides/neon-vs-supabase-free-plan).

## Cheapest deployment analysis (2026-12-19)

**Recommended: everything on Cloudflare, $0 on the free plan** - static SPA (Workers static assets), one Hono Worker, Durable Object per table, D1.

Free-plan limits that matter ([Workers limits](https://developers.cloudflare.com/workers/platform/limits), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)):
- Worker requests: 100,000/day; CPU 10 ms per invocation (waiting on I/O does not count); bundle 3 MiB compressed.
- D1: 5 GB, 5M rows read/day, 100k rows written/day.
- Durable Objects: 100k requests/day, 13,000 GB-s/day; incoming WebSocket messages count 20:1 toward requests, outgoing are free; idle hibernating objects are not billed for duration ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing)).

Budget sanity check: a poker action is a few tiny WebSocket messages, so 100k DO requests/day (about 2M incoming messages at the 20:1 ratio) is far above friends-only play. The real risk is accidentally preventing hibernation (timers, pending promises) which burns the duration quota; design for alarms and measure.

**Going public/commercial:** the Workers Paid plan (verify the current price; I believe about $5/month) lifts these limits and permits commercial use. No code changes needed.

**Alternatives considered**
- Vercel + Fly.io: roughly $2-5/month for Fly, Vercel Hobby is non-commercial only. More moving parts, two vendors.
- Always-on VM (Oracle Cloud Always Free): free and flexible, but signup friction, capacity limits and reported allowance changes in 2026; you operate the server yourself.
- Render/Railway/Koyeb free tiers: sleeping, credit-based or card-hold terms; unreliable for live tables.
- Next.js via OpenNext on Workers: possible, but pre-1.0 adapter and a tight 3 MiB free-plan bundle ([OpenNext docs](https://opennext.js.org/cloudflare/troubleshooting)).

**CI/CD**: `.github/workflows/ci.yml` runs format, lint, typecheck, tests and a build on every push and pull request, plus a weekly dependency audit. On `master`, when the repository variable `DEPLOY_ENABLED` is `true`, a deploy job applies D1 migrations (once a database is bound) and runs `wrangler deploy`, using the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.

## Database (D1) setup

Saved profiles need one D1 database. Until it is bound the app works as before; the account page just says profiles are not switched on. One-time steps, run from `apps/worker`:

1. `npx wrangler d1 create p3poker` prints a `database_id`.
2. Add to `apps/worker/wrangler.jsonc` (done: the binding is named `DB`, which the code expects; `wrangler d1 create` offers to add one under another name, so check it):
   ```jsonc
   "d1_databases": [{ "binding": "DB", "database_name": "p3poker", "database_id": "<the id>", "migrations_dir": "migrations" }]
   ```
3. Give the `CLOUDFLARE_API_TOKEN` used by CI the permission **Account > D1 > Edit** (Cloudflare dashboard > My Profile > API Tokens). Without it the migration step fails and the deploy stops there.
4. Push. The deploy job applies `migrations/*.sql` to the remote database (`wrangler d1 migrations apply DB --remote`) before it deploys the Worker. The step is skipped while no database is bound.

Locally, `npm run dev` applies the migrations to a SQLite file in `apps/worker/.wrangler` whenever the binding is present. Add a migration as the next numbered file in `apps/worker/migrations/` and never edit one that has shipped.

Signing in keeps working if the database is down or not migrated: the profile is skipped for that sign-in.
