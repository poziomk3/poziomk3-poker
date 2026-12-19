# Overview

## Vision
A poker site for the owner and friends with two separate features: (1) a GTO study toolkit and (2) private tables to play with friends, where finished hands can be compared to what a solver would do. [Owner]

## Scope
- Game: Texas Hold'em, No-Limit. Cash games and tournament-style play. [Owner]
- Architecture must allow other variants later (PLO, short deck, ...), so the engine takes game rules as configuration rather than hard-coding them. [Owner, Proposed approach]
- No currency at all: chips exist only within a table, set by the host at creation. No real-money gambling. [Owner]

## Users
- Now: the owner and friends. [Owner]
- Later: possibly public and monetized; some hosting spend acceptable then. [Owner]

## Phasing [Owner decision, details Proposed]
1. **Phase 1 - Tables**: poker engine, create/join table, NLHE cash with Google-authenticated hosts and guests. Deploy early for friends to test.
2. **Phase 2 - Post-hand review**: private per-player solver review (preflop data first); evaluate how it looks and feels.
3. **Phase 3 - Trainer**: theory, range study, drills, progress tracking.
4. **Phase 4 - Extend**: hand-history import, tournaments, deeper postflop, more variants, monetization.

Rationale for the order: the owner wants a deployed, testable product with friends as early as possible; review and trainer both reuse the engine and range data built along the way.

## Non-functional
- **Cost**: as cheap as possible now; design so a paid tier is a config change, not a rewrite. [Owner]
- **Fairness/security**: server-authoritative deck and hidden cards; no other player's hole cards ever sent to a client; secure shuffle (CSPRNG). [Proposed]
- **Monetization-readiness**: avoid licenses incompatible with commercial use (hosting tiers, solver data, chart sources). [Owner, Proposed checks]
- **Responsive / mobile-friendly UI**, since friends will play on phones. [Proposed]
- **Maintainability**: shared pure poker-engine module used by trainer, tables and tests. [Proposed]
