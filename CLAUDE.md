# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status

Greenfield repo (no commits, no source yet). Stack, build and test commands are **not decided** — do not assume any. When a technology is chosen, record it here along with the real build/lint/test commands (including how to run a single test), and delete this section.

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
