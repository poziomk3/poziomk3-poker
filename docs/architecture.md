# Architecture and code rules

The rules every change follows. Each has an ID so reviews, commits and lint messages can point at it. "Enforced by" says what stops a violation; where it says *review*, nothing automatic does, so be strict with yourself.

If a rule is wrong or in the way, change the rule here in the same commit as the code, with the reason. Do not quietly break it.

## 1. Big picture

```
packages/engine   pure poker rules                     (no dependencies on other code of ours)
packages/table    table lifecycle + client protocol    -> engine
packages/review   post-hand math review, range notation and range equity (shared with the trainer) -> engine
apps/worker       Cloudflare Worker + Durable Object   -> table
apps/web          React SPA                            -> table, review, engine (display helpers only)
```

| ID | Rule | Enforced by |
|---|---|---|
| A1 | Dependencies point one way, down the diagram. `table` and `review` never import each other. Packages never import apps. | review, package manifests |
| A2 | Other code imports a package only through its `index.ts`. No deep imports (`@poker/table/src/...`). | lint |
| A3 | The server is the authority on the game. The client sends intents and renders the `TableView` it receives. It never decides legality, pots or winners. Deriving a display label from data it already has (for example "Pair of Kings") is fine. | review |
| A4 | Hidden information (deck, other players' hole cards) exists only inside `engine`/`table` state and per-player views. Every new message to a client goes through `viewFor` or `reviewDataFor`. | tests in `packages/table` |
| A5 | Logic lives in the lowest layer that can host it and is testable in plain Node. The Durable Object and React components stay thin. | review |

## 2. Packages (`packages/*`)

| ID | Rule | Enforced by |
|---|---|---|
| P1 | Pure and deterministic: no DOM, no Workers APIs, no `Date.now()`, no `Math.random()`. Time (`now`) and randomness (`rng`) are passed in. State is plain JSON. | review, tests |
| P2 | One responsibility per file. Aim for 300 lines, never more than 400 (code only, tests excluded). Split by concept (`positions.ts`, `assumptions.ts`), not by "part 1 / part 2". | lint `max-lines` |
| P3 | The public API is whatever `index.ts` exports. Keep it small. | review |
| P4 | Types shared with clients (protocol, views) live in `table/src/types` and are the single source of truth. | review |

## 3. Web app (`apps/web/src`)

```
app/        composition: bootstrap, routes, pages, shell          may import features, shared
features/   one folder per user-facing capability                 may import shared only
shared/     generic building blocks used by 2+ features           imports nothing above it
```

A feature folder looks like this:

```
features/<name>/
  index.ts            the feature's public API; the only file others may import
  components/         React components: Name.tsx + Name.module.css + Name.test.tsx
  hooks/              useThing.ts (+ test): state, effects, IO
  lib/                pure functions and constants (+ tests): no React, no DOM
```

`shared/` is split into `ui/` (components, each in its own folder), `lib/` (pure helpers), `api/` (HTTP client), `router/` (the tiny history router), `audio/`, `i18n/`, `amounts/` (writing chip amounts as chips or big blinds: a provider, `useAmounts()` and the switch) and `styles/`. Every one of them has an `index.ts`. Any amount a player reads goes through `useAmounts().format`, never `toLocaleString()`.

| ID | Rule | Enforced by |
|---|---|---|
| W1 | Dependency direction: `app` → `features` → `shared`. A feature never imports another feature; pages in `app/pages` compose features. If two features need the same thing, it moves to `shared/`. | lint `no-restricted-imports` |
| W2 | Cross-folder imports use the `@/` alias and go through `index.ts` (`@/features/table`, never `@/features/table/components/Seat`). Inside a feature use relative paths, at most one `../`. | lint |
| W3 | Components render. Hooks own state, effects and IO. `lib/` is pure. If a component contains logic worth testing, move it to `lib/` or a hook. | review |
| W4 | Components do not call `fetch`, open `WebSocket`s or touch `localStorage`. They use `shared/api`, `shared/audio` or a feature hook. | lint `no-restricted-globals` |
| W5 | `lib/` files import no React and no browser globals. | lint |
| W6 | Named exports only (default exports only for config files). Props are a named interface. One exported component per file. | review |
| W7 | Keep components under about 150 lines. A bigger one has an inner part that wants to be its own component or hook. | lint `max-lines` (400 hard limit) |
| W8 | Server data is typed with the `@poker/table` protocol types. Never redefine them in the web app. | review |

### Styling

| ID | Rule | Enforced by |
|---|---|---|
| C1 | Styles are CSS Modules: `Name.module.css` next to `Name.tsx`, imported as `s`. Class names are local, camelCase when used from TypeScript (`s.potArea`). | lint (no string `className`) |
| C2 | Global CSS exists only in `shared/styles/`: `tokens.css` (CSS variables), `base.css` (reset and element defaults), `utilities.css` (a few `u-*` helpers). Nothing else is global. | review |
| C3 | Colours, radii and shadows come from tokens (`var(--gold)`). A hex colour in a component stylesheet is a smell: add or reuse a token unless it is a one-off effect. | review |
| C4 | A component styles itself only. A parent positions a child through a wrapper element or a prop, never by reaching into the child's class names. | review |
| C5 | Reusable look = reusable component (`Button`, `IconButton`, `Popover`, `Drawer`, `Panel`, `Avatar`, `PlayingCard`), not copy-pasted CSS. | review |
| C8 | Icons come from `lucide-react` (import the icon you use, never the whole set), always `aria-hidden`; an icon-only control gets its name from `IconButton`'s `label`. | review |
| C6 | Conditional classes use `cx(...)` from `@/shared/lib`; template-string class names are a lint error. | lint |
| C7 | Keyframes live in the module of the component that uses them. Motion shared by several components is a global `u-*` utility class (`u-slide-in`, tuned with the `--sx` and `--slide-ms` custom properties), because a module cannot reference a global keyframe by name. | review |

### Text and languages

Only English exists today, but no sentence is written inside a component, so adding a language is translating catalogs rather than hunting through the code. The small typed layer is in `shared/i18n`; it uses the ICU message syntax, so the catalogs can move to a library or a translation service later without being rewritten.

| ID | Rule | Enforced by |
|---|---|---|
| I1 | Words on screen live in a `messages.ts` beside the feature (also `app/`, `shared/ui`, `shared/api`), made with `createMessages({ en: {...} })`. A component calls `const t = useText()` and writes `t('hero.title')`. No literal text in JSX, and none in `aria-label`, `title`, `placeholder`, `alt` or `label` (the brand name `p3poker` is the one exception). | lint `no-restricted-syntax` |
| I2 | Keys are `area.part` (`lobby.start`, `info.refills.off`) and the English catalog is the source of truth: it types the keys. Another language goes beside `en` in the same call and may be partial; a missing message falls back to English. | types, `catalogs.test.ts` |
| I3 | Never build a sentence by joining pieces or by choosing between words in code. Use placeholders and the ICU forms: `{name}`, `{n, plural, one {# card} other {# cards}}`, `{kind, select, a {..} other {..}}`, `{chips, number}`. Translators may reorder words but not code. | review, `catalogs.test.ts` parses every message |
| I4 | Code never compares or branches on translated text. A value that is shown carries an id (`presets` have `id: 'allin'`, a hand has `id: 'flush'`) and the screen turns it into words. | review |
| I5 | Pure `lib/` code does not call a hook: it receives the translator as an argument (`actionText(a, kind, t)`, typed with the feature's `Text`). | review |

To add a language: add its code to `LOCALES` in `shared/i18n/locale.ts`, then add the translations beside each `en` catalog. `catalogs.test.ts` fails if a translation uses different placeholders from the English text or names a message that does not exist. `pickLocale(navigator.languages)` chooses the language; there is no switcher in the UI yet.

## 4. Worker (`apps/worker/src`)

```
index.ts            wires the app and re-exports the Durable Object. No logic.
app.ts              createApp(): Hono instance, middleware, mounts the routes
env.ts              Env bindings and the Hono environment type
auth/               session.ts (sign/verify), cookies.ts, middleware.ts, google.ts (OAuth, safeNext), names.ts
routes/             one Hono sub-app per resource: me.ts, auth.ts, tables.ts, profile.ts (profile and pictures), dev.ts
profiles/           saved profiles: store.ts (D1 queries behind a ProfileStore interface), image.ts (sniff and size-check uploads)
table-do/           TableDO.ts (plumbing), dispatch.ts (message -> Table call), alarms.ts (when to wake / expire)
test/               shared test helpers (a fake TABLES namespace, a D1 stand-in on node:sqlite)
migrations/         numbered D1 schema files, applied by wrangler; shipped files are never edited
```

| ID | Rule | Enforced by |
|---|---|---|
| K1 | No game rules in the Worker. Routes validate input and call `@poker/table`. The Durable Object parses, dispatches, persists, broadcasts. Transient messages that change nothing (emotes) are relayed to every socket without being saved. | review |
| K2 | Only `table-do/TableDO.ts` imports `cloudflare:workers`. Everything else runs in plain Node so it can be unit-tested. | lint |
| K3 | Every external input (HTTP body, query, WebSocket message, OAuth response) is validated once at the boundary and then trusted inside. | review, tests |
| K4 | Secrets come from `env`, never from code, and are never logged. `DEV_LOGIN` is read in exactly one place. | review |
| K5 | Time-based work uses Durable Object alarms, never `setTimeout`. | review |
| K6 | The D1 `DB` binding is optional. Code reaches it only through `profilesOf(env)`, which returns null without it, and a database error must never block sign-in or table play. Uploaded files are identified by their first bytes, never by name or declared type, and are served with `nosniff` and a sandboxing content policy. Pictures are never cached blindly: `/api/avatar/:id` answers `private, no-cache` with an `ETag` made from the profile's version (a repeat visit costs a 304), and "no picture" is `no-store`. A long `max-age` here once made players' own and friends' pictures show stale ones for minutes. | review, tests |

## 5. Tests

| ID | Rule |
|---|---|
| T1 | Pure logic gets unit tests (`lib/`, packages, worker `auth/`, `dispatch`). These are the cheapest and most valuable tests; write them first. |
| T2 | Components get behaviour tests with Testing Library: query by role and text, click like a user, assert what is visible or what callback fired. No snapshots, no CSS class assertions. |
| T3 | Hooks that wrap IO are tested with a fake at the boundary (a fake `WebSocket`, a mocked `fetch`). The network is never real in tests. |
| T4 | No test depends on real time or randomness: use fake timers and seeded RNGs. |
| T5 | A bug fix starts with a failing test that reproduces it. |
| T6 | Tests sit next to the code (`Name.test.tsx`) in `apps/*`; packages keep their `test/` folder. Test files are exempt from the size limit. |
| T7 | Every package must keep at least 80% statements, branches, functions and lines (`npm run coverage`, run by `npm run check` and in CI; the minimum lives in `vitest.coverage.ts`). It is a floor, not a goal: pure `lib/` and packages should sit far above it, and a test written only to raise the number is a smell. A file may be excluded only if it cannot run in plain Node, with the reason beside the exclusion (today: `TableDO.ts`, which imports `cloudflare:workers`, and `main.tsx`, which only mounts the app). |

## 6. Conventions

- **Files:** components `PascalCase.tsx`, hooks `useThing.ts`, everything else `camelCase.ts`. Folders are lowercase. Stylesheets match their component.
- **Comments** explain why, not what. Link a rule ID if you are working around one.
- **Commits:** Conventional Commits, scope = package or app (`feat(web): ...`, `refactor(table): ...`). A refactor commit changes no behaviour; keep moves and edits in separate commits where practical.
- **Format and lint:** Prettier formats, ESLint checks. CI runs `format:check`, `lint`, `typecheck`, `coverage` (the tests plus the 80% floor) and the build. Run `npm run check` locally before pushing.
- **Docs:** a decision that changes a rule, a layer or the stack updates `docs/` and `CLAUDE.md` in the same commit.
- **Secrets:** never in git. `.dev.vars` and `.env*` are ignored; commit only the `.example` files.

## 7. Dependencies and security

- `npm run audit:prod` (any severity) and `npm run audit:all` (high and critical) run in CI as a separate `security` job on every push and PR, and weekly on a schedule so a new advisory surfaces without a push. The job is reported but does not gate deploys, so an advisory with no fix cannot block an unrelated release.
- Dependabot opens the fixing PRs (`.github/dependabot.yml`): weekly for npm, monthly for GitHub Actions.
- Add a dependency only when it earns its weight: the Worker bundle must stay under 3 MiB compressed, and every package is something to patch later.
- Secrets never go in git (see section 6). `DEV_LOGIN` must never be set on the deployed Worker.

## 8. Commands

```
npm run dev            Worker (:8787) + Vite (:5173) together
npm run check          everything CI runs: format:check, lint, typecheck, coverage, audit
npm run lint           ESLint (the mechanical architecture rules)     npm run lint:fix
npm run format         Prettier --write                               npm run format:check
npm test               Vitest in every package (apps/web uses jsdom + Testing Library)
npm run coverage       the same tests with coverage; fails below 80% in any package (report in each package's coverage/)
npm run typecheck      tsc everywhere
npm run audit:prod     known vulnerabilities in shipped dependencies
```

## 9. Known gaps (be honest)

- Component stylesheets still contain one-off hex colours (C3). Move them to tokens when you touch a file.
- Some English still comes from outside the web app, so it is not translatable yet: the review's headlines, takeaways, stat labels and assumed ranges (`packages/review`), error text from the table and the Worker, the hand names the table sends with a result, and the emote `label` in `@poker/table` (the web app ignores it). The way to fix each is to send an id plus values and let the web app word it, as already done for presets and hand names under a player's name.
- The keyboard shortcuts (F, C, R, X) are fixed letters, not translated.
- The chips / big blinds switch (`shared/amounts`) does not reach the review's own sentences (`packages/review`, see above), which always quote chips. The hand history writes old hands in the table's current big blind, so it is off if the host changes the blinds mid-game.
- There is no browser end-to-end test in CI. Component and integration tests run in jsdom against a fake `WebSocket`; the local `npm run dev` (plus `npm run smoke -w @poker/worker`) is the real end-to-end check.
- `TableDO` itself is not unit-tested (it needs the Workers runtime). Its logic lives in `dispatch.ts` and `alarms.ts`, which are.
- Coverage numbers are not collected.
- Layout and animation are verified by eye. jsdom has no layout engine, so no test can catch a visual regression.
