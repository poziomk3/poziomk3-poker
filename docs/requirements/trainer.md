# GTO Trainer

Goal: offer the tools existing GTO study sites offer, in one place, with progress tracking. [Owner]
The owner will benchmark against existing sites and list the must-have tools (see open questions).

## Status
- Built: the trainer hub at `/trainer` and the bet-sizing maths page at `/trainer/math` (calculator for pot odds, equity needed, minimum defence, bluff break-even, bluffs in a balanced range and SPR, a table for the usual bet sizes, and the formulas written out). It needs no account, so guests can use it.
- Built: the equity calculator at `/trainer/equity`: an exact hand or a range for each player (a 13x13 grid you can click or drag across, a text box that reads and writes notation such as `QQ+, ATs+, A5s-A2s`, and Top 10/25/50% and Any hand presets), an optional board of 0, 3, 4 or 5 cards, and the answer as a split bar with its error margin (40,000 random deals, worked out in small pieces in the browser). The 13x13 grid and the range notation are the base for range study and drills.
- Built: our own solver, first for heads-up push or fold (`packages/solver`), and the push/fold charts at `/trainer/pushfold`: the small blind's shove range and the big blind's call range for every stack from 1 to 20 big blinds (half-blind steps), shown as a 13x13 grid filled by how often each hand is played, with the average result of each hand and a plain verdict (always, never, or a mix). Chips only, no tournament pay jumps (no ICM). The equilibrium is verified, not just plotted: each chart's exploitability (what a best reply could gain) is about 0.0000001 big blinds, and the stored charts are re-checked in tests.
- Built: push/fold drills at `/trainer/drills`. A random hand and stack, you push or fold as the small blind or call or fold as the big blind (buttons or the P, C, F keys, N for the next hand), then the solver's frequency, what each action earns, and what your choice cost in big blinds. A hand the solver mixes counts either way. Seat and depth can be filtered, and the score (hands, correct, big blinds lost, streaks) lasts until you leave the page; saved progress needs the accounts database and comes later.
- Built: range study at `/trainer/ranges`: pick a spot and a stack depth and read the equilibrium range off a 13x13 chart whose squares are split by action (fold, push or call). A panel next to it writes each action's range as text (the hands that always take it as notation like `22+, A2+, K4s+`, a copy button, and the hands that only sometimes do, with their share), and hovering a hand shows each action's frequency and value. Only heads-up push/fold spots exist so far (small blind first to act, big blind facing a push, 1 to 20 big blinds); the page says what is missing instead of guessing. New spots plug in through `lib/rangeStudy.ts` when data for them is trustworthy.
- Built, not shipped: a general CFR+ tree solver in `packages/solver` and a heads-up raise-or-jam tree on it. It is verified as a solver, but its preflop charts depend on an unmeasured assumption about postflop play, so no charts or page are published from it yet (see open question 11).
- Next: the hand-history parser and replay (needs GGPoker sample files from the owner), then the deeper-stack preflop solver and the range study built on it.
- Benchmark: GTO Wizard. Its Study, Practice (Trainer), Range Builder and Analyzer are the tools to match; its library of millions of solved spots is not. Where we have no data the app says so.

## 1. Theory (static content) - P0
- Pure theory pages with explanations and the math: pot odds, equity, EV, minimum defense frequency, alpha, fold equity, break-even bluff percentage, SPR, blockers, MDF vs bet size, combinatorics. [Owner]
- Interactive formula widgets (enter pot/bet, see required equity). [Built: `/trainer/math`]
- Glossary. [Proposed]

## 2. Range study - P0 (preflop), P1 (postflop)
- Browse ranges by **position**, **action line** (open, 3-bet, 4-bet, vs limp, squeeze, ...), **stack depth**, **bet/raise sizing**, number of players (e.g. 6-max, heads-up, 9-max). [Owner]
- 13x13 grid with mixed-strategy display (fold/call/raise frequencies per hand). [Proposed]
- Hand-detail view: EV, equity, combos. [Proposed]
- Range comparison (e.g. BTN open vs CO open). [Proposed]
- Later: postflop strategy browser per board texture / flop, with bet-size frequencies. [Owner, P1+]

## 3. Scenario simulation / drills - P0 (preflop), P1 (postflop)
- Drill mode: given position, stack, action history and hand, user picks action; compare to GTO frequencies and score it. [Owner]
- Configurable drills: pick positions, stack depths, spot types. [Proposed]
- Spaced repetition: resurface spots the user got wrong. [Proposed]
- Equity calculator (hand vs hand/range vs range, board) and a hand-range builder. [Built: `/trainer/equity`; it does not show win and tie shares separately, only the split of the pot]
- Quizzes on theory/math. [Proposed]

## 4. Progress tracking - P1
- Per-user history of drills: accuracy, EV loss per decision, by position/spot type/stack depth. [Owner]
- Weak-spot report and streaks. [Proposed]
- Requires an account (Google). Guests: local-only progress at most. [Proposed]

## 5. Hand-history import and performance analysis - P2
- Import real-play hand histories (e.g. from GGPoker, which the owner called "poker gg") and assess performance against the solver. [Owner]
- Feasibility notes [Proposed, **to verify**]:
  - Direct API/account linking to a poker site is unlikely to exist or be permitted; the realistic approach is **user uploads exported hand-history text files** (or pastes them) which we parse.
  - Each site has its own text format; start with one (GGPoker) via a parser module, add others later.
  - Check the site's terms of service on hand-history use/third-party tools before building.
  - Analysis is only as good as solver coverage: spots outside our data cannot be graded (show "no data" instead of guessing).

## Data source - key dependency
The trainer needs solver output (ranges/frequencies). Options: [Proposed]
1. Run an open or commercial solver ourselves for chosen spots and ship processed output as compact static files.
2. Use open data sets if licensing permits.
3. Approximate with equity-based models for quick feedback where no solved data exists.

Constraints: license must allow commercial use later; file size must fit free static hosting; real-time postflop solving in the browser/server is expensive, so postflop starts with a limited set of precomputed spots.
