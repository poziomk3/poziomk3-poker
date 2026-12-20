# p3poker

Poker web app with two goals:

1. **GTO trainer** - practice game-theory-optimal play with several training modes.
2. **Friend tables** - create a poker table in seconds and play in real time. Sign in with Google or join as a guest.

Target: free or near-free hosting.

## Status

Friend tables work end to end: Google login or guest, host-set rules, live play, a private post-hand review and hand history. The GTO trainer is not started. See [docs/](docs/README.md) for requirements, technology choices, deployment and the brand brief.

## Run it locally

Needs Node 20+.

```
npm install
npm run dev
```

`npm run dev` starts the Worker (wrangler, port 8787) and the web app (Vite, port 5173) together and creates `apps/worker/.dev.vars` with a random secret on first run. Stop both with Ctrl+C.

1. Open http://localhost:5173. Edits under `apps/web` reload instantly.
2. Creating a table needs a Google login. Locally, http://localhost:5173/api/dev/login?name=Alice fakes one (works only because `DEV_LOGIN=1` is in `.dev.vars`; never set it in production).
3. For more players, open the table link in a private window or another browser and join as a guest. Each browser is its own player.

Other commands: `npm test`, `npm run coverage` (tests plus an 80% minimum per package), `npm run typecheck`, `npm run lint`, `npm run format`, `npm run build -w @poker/web`. `npm run check` runs everything CI runs (format, lint, typecheck, tests with the coverage minimum, dependency audit). The code rules are in [docs/architecture.md](docs/architecture.md).
