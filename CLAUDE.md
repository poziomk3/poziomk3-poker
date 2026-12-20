# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Early implementation. Build order: tables -> post-hand review -> trainer. Stack (see `docs/technologies.md`): TypeScript, npm workspaces, Vite + React SPA as Workers static assets, Hono Worker, one Durable Object per table, D1, GitHub Actions CI/CD. All on Cloudflare's free plan; keep the Worker bundle under 3 MiB compressed. Planning docs live in `docs/` (`requirements/` split by trainer/tables/accounts); keep them in sync with decisions.

Commands (run from repo root):
- `npm run dev` - Worker (:8787) + Vite (:5173) together for local play; open http://localhost:5173 and fake a Google login at `/api/dev/login?name=Alice` (see README)
- `npm install` - install all workspaces; `npm test` - Vitest in every package; `npm run coverage` - the same with coverage, failing under 80% (statements, branches, functions, lines) in any package (limit and exclusions in `vitest.coverage.ts`); `npm run typecheck` - tsc everywhere
- `npm run check` - everything CI runs (format:check, lint, typecheck, coverage, audit); `npm run lint` / `lint:fix` (ESLint enforces the architecture rules), `npm run format` (Prettier), `npm run audit:prod` (known CVEs in shipped dependencies)
- single test: `npx vitest run test/hand.test.ts -t "name"` inside `packages/engine` or `packages/table`
- local Worker: put `SESSION_SECRET` and `DEV_LOGIN=1` in `apps/worker/.dev.vars` (see `.dev.vars.example`), run `npm run dev -w @poker/worker`, then `BASE=http://127.0.0.1:8787 npm run smoke -w @poker/worker` for an end-to-end WebSocket check. `GET /api/dev/login?name=X` fakes a Google login locally only.
- web app: `npm run dev -w @poker/web` (Vite on :5173, proxies `/api` and WebSockets to wrangler on :8787, so run both). `npm run build -w @poker/web` writes `apps/web/dist`, which `apps/worker/wrangler.jsonc` serves as static assets (SPA fallback; `/api/*` runs the Worker first).

## Architecture

Three layers, each depending only on the one above it:
1. `packages/engine` - pure NLHE rules: cards, evaluator, side pots, hand state machine. `HandState` holds hidden info (deck, hole cards) and must stay server-side; `visibleEvents(state, seat)` is the only sanctioned way to derive what a player may know (the future post-hand review must use it).
2. `packages/table` - pure table lifecycle on top of the engine: seating, host-set `TableSettings`, rebuys, turn deadlines, button, auto-fold for leavers, and `viewFor(playerId)` which produces the per-player JSON sent to clients. State is plain JSON (`TableState`); time is passed in as `now`, never read from a clock. Also defines the WebSocket protocol types.
3. `apps/worker` - Cloudflare Worker (Hono) + `TableDO`. HTTP: signed-cookie sessions (Google OAuth by hand, guests by name, no external auth library), `POST /api/tables` (Google login required), `/api/tables/:id/ws` forwards to the table's Durable Object with trusted `x-player-*` headers. `TableDO` uses the WebSocket Hibernation API: it persists `TableState` to storage after every change and uses alarms, never `setTimeout`, so idle tables cost nothing. With no sockets connected it finishes the running hand but starts no new one, and idle tables self-delete after 6h.

3b. `packages/review` - pure post-hand review: `reviewHand({events, heroSeat, names})` replays one player's filtered event log (never the full hand log) and rates each decision with Monte Carlo equity vs pot odds ("math check", not solver output). It runs in the browser; `Table.reviewDataFor` is the only server-side producer of its input and cuts a folder's log at their fold. Uses `fastEval` ids (`cardId`) from the engine. Regenerate the preflop hand ranking with `npm run gen:preflop -w @poker/review`.
4. `apps/web` - Vite + React SPA, no router/state libraries. Folders: `app/` (shell and pages, composes features), `features/<name>/` (`components/`, `hooks/`, `lib/`, public `index.ts`), `shared/` (ui, lib, api, router, audio, styles). Styling is CSS Modules next to each component; only `shared/styles` is global. Words on screen never sit in a component: each feature has a `messages.ts` (ICU-style, `shared/i18n`), read with `useText()`, and lint rejects literal JSX text (rules I1-I5). `useTable` owns the WebSocket (auto-reconnect) and the page renders whatever `TableView` the server sends. The client never computes game state; legal actions come from the server's `view.legal`.

**Code rules live in `docs/architecture.md`** (rule IDs like W1, C1, K2). Read it before changing code; ESLint enforces the mechanical ones (dependency direction, `@/` imports through `index.ts`, no string `className`, React-free `lib/`, no IO in components, `cloudflare:workers` only in `TableDO.ts`). A change to a rule updates that doc in the same commit. Tests sit next to the code (`Name.test.tsx`); fix a bug by first writing the failing test.

Keep logic in layers 1-2 (testable in plain Node); the Durable Object should stay plumbing (`table-do/dispatch.ts` and `alarms.ts` hold its testable logic).

Commits follow Conventional Commits (`feat(table): ...`, `fix(engine): ...`, `docs:`, `ci:`, `chore:`; scope = package name).

The product is called **p3poker** (always lowercase). Brand brief: `docs/branding.md`. The repo, Worker (`poziomk3-poker`, renaming it would create a new deployment), `@poker/*` package scope and localStorage keys intentionally keep their old names.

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
