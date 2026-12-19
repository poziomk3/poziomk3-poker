# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Early implementation. Build order: tables -> post-hand review -> trainer. Stack (see `docs/technologies.md`): TypeScript, npm workspaces, Vite + React SPA as Workers static assets, Hono Worker, one Durable Object per table, D1, GitHub Actions CI/CD. All on Cloudflare's free plan; keep the Worker bundle under 3 MiB compressed. Planning docs live in `docs/` (`requirements/` split by trainer/tables/accounts); keep them in sync with decisions.

Commands (run from repo root; only `packages/engine` exists so far, with a pure no-I/O NLHE engine whose state holds hidden info and must stay server-side; use `visibleEvents` for per-player views):
- `npm install` - install all workspaces
- `npm test` - all workspace tests (Vitest); `npm run typecheck` - tsc
- single test: `npm test -w @poker/engine -- -t "name"` or `npx vitest run test/engine.test.ts` inside `packages/engine`

Owner: poziomk3 (software engineer, implements this together with Claude). Requirements will be specified incrementally; ask before inventing scope.

## Product goals

1. **GTO trainer** — users practice game-theory-optimal poker play. Multiple training modes are needed (to be specified).
2. **Quick private tables** — create a table in a few clicks and play with friends in real time.
3. **Auth** — Google login, plus **guest play** (no account) so friends can join a table instantly. Guests must be able to join/play tables; decide explicitly what (if anything) guests can persist from training.

## Constraints that shape architecture

- **Hosting must be free or nearly free.** Prefer free tiers (static hosting + serverless/edge or a single small instance). Check that any chosen service's free tier supports what we need, especially **long-lived WebSockets** for live tables, before committing to it.
- Frontend is certain; whether a dedicated backend is needed is open. Likely split of concerns:
  - GTO training can plausibly run client-side (precomputed strategy charts/ranges shipped as static data) — a backend may not be required for it.
  - Multiplayer tables need authoritative server-side game state (deck/shuffle, hidden cards, action validation, timers); the client must never receive other players' hole cards.
- Poker rules/hand-evaluation logic should be a pure, framework-independent module so it can be shared by the trainer, the table server and tests.
- GTO strategy data is precomputed/imported (solver output is gitignored under `data/solver-output/`; commit only small fixtures or the processed, compact form).

## Environment notes

- Developed on Windows 11 (PowerShell/Git Bash). A Python `.venv/` exists at the repo root (gitignored), so Python may be used for tooling or solver/data scripts, but this is not a confirmed backend choice.
- Secrets (Google OAuth client secret, session/JWT secrets, DB URLs) go in `.env` files, which are gitignored; keep a committed `.env.example` listing variable names only.
