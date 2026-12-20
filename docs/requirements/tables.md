# Friend Tables

Goal: create a table in seconds and play No-Limit Hold'em with friends, with optional solver review after hands. [Owner]

## 1. Table creation - P0
- **No currency or bankroll system.** The host sets the starting stack when creating the table and everyone is dealt in with that amount; chips exist only inside the table. [Owner]
- Create a table and get a shareable link/code. Guests join without an account. [Owner]
- Finding a table again: the browser remembers the tables you opened (up to 8, for 3 days), host or guest, and the home page lists them above everything else, with a count in the top bar on every page. Dead tables are checked and dropped, and each can be forgotten. [Done] Limit: it is per browser, so another device does not see them. [Proposed: for signed-in players, keep the list in D1 so it follows the account.]
- Configurable rules [Owner]:
  - Starting stack depth (in big blinds)
  - Time to act (decision timer)
  - Rebuy / refill: host chooses off, limited (host sets max count per player) or unlimited; a refill is only possible at 0 chips and resets the player to the starting stack. All of these are host-set options at creation; defaults are not decided yet. [Owner]
- Further settings [Proposed]:
  - Blinds and ante, blind-increase schedule (tournament mode)
  - Max seats (2-9), game format: cash or tournament
  - Min/max buy-in, top-up rules, time bank
  - Private (link/code only) vs password; host controls (kick, pause, change settings between hands)
  - Run-it-twice, straddle, auto-muck/show rules (later)
  - Table expiry after inactivity

### Host controls during play [Owner]
- The host can change the table settings at any time, before or during the game (seats, starting stack, blinds, turn timer, refills). A hand already in progress keeps the blinds it started with; changes apply from the next hand and never touch anyone's current chips. Seats can only shrink over empty seats.
- The host can remove a player. Mid-hand the player folds automatically when their turn comes and is gone when the hand ends, taking their chips with them. A removed player cannot sit down again at that table (tracked by player id, so a guest who clears cookies could get around it; acceptable for friends' tables). [Proposed]
- Not built yet: transferring the host role, pausing the game, kicking spectators.

## 2. Gameplay - P0
- Full NLHE hand flow: blinds, dealing, betting rounds, all-ins with side pots, showdown, split pots. [Proposed]
- Server-authoritative engine; action validation; timers with auto-fold/check on timeout. [Proposed]
- Reconnect after disconnect without losing seat. [Decided] A player who drops while in a hand is waited for like anyone else (the turn clock acts for them). A player who is disconnected when a hand starts is not dealt in: they keep their seat and chips and are dealt back in at the first hand after they reconnect. With fewer than two connected players the game pauses and carries on when someone returns. Their seat shows an offline icon. [Proposed: a manual sit-out / away status.]
- Spectators who see no hidden cards. [Proposed, P1]
- Chat, emotes, hand log, sounds, animations. [Proposed, P1]
- **Amounts as chips or big blinds** [Decided]: a switch in the table's settings popover (the gear) shows every amount either as chips ("1,200") or as big blinds ("12 BB", to one decimal). It covers stacks, bets, the pot, the action buttons and the bet-size input (typed in big blinds, sent to the server as chips), the hand history and the host's player list. It is the viewer's own choice, kept in the browser (not a host setting), and the default is chips. The table's rules in the info panel always show both. [Open: the review's own sentences, which come from `packages/review`, still quote chips.]
- Seat/lobby: ready check, host starts game; late join between hands. [Proposed]

- **Emotes** [Decided]: seated players can send short animated reactions that appear beside their avatar for a few seconds. There are 18, in two groups: everyday reactions (including a monkey covering its eyes and a freezing face that also frosts over the sender's seat with falling snow) and poker ones (fire, shark, fish, bluff, a skull...). Each one has its own short sound and several different animations that take turns, so it does not look the same twice. The button that opens them sits beside your own name plate. Meme emotes (pepega, blood trail) were tried and dropped for now because the drawn versions looked bad. They are a fixed list, no free text, so there is nothing to moderate. The server throttles them per player (at least 1.5 s apart, at most 5 in 20 s) and the client mirrors the rule so the buttons wait instead of erroring. Emotes are relayed to everyone and are not saved with the table. [Proposed: whether the host can switch them off for the table.]

## 3. Tournament mode - P1/P2
- Fixed starting stacks, blind levels on a timer, eliminations, payouts/placement, late registration optional. [Owner: "cash or tournament style"; details Proposed]

## 4. Post-hand solver review - P1
Personal, per-player feedback on the player's own decisions.

- **Private**: each player sees only their own review; nobody else sees it. [Owner]
- **Timing**: available for a player as soon as the hand is over *for that player*, e.g. right after folding preflop, without waiting for the rest of the hand. [Owner]
- **Information boundary**: the review may use only what that player knew or learned during the hand. [Owner]
  - Hero's own hole cards, board, actions, stack sizes, positions, bet sizes: always usable.
  - Opponents' hole cards: only if shown at showdown (and only those shown to this player).
  - A folded player must not learn anything about later streets or other hands (cards dealt later, board runout, opponents' cards) through the review. If they folded preflop, the review covers the preflop decision only.
- **Content** [Owner]:
  - Rating of each decision: correct / better available / worse, compared with the solver's strategy for that spot. Example: "folding was correct", or "you should not fold this hand from this position".
  - At showdown: review of earlier streets, plus the opponent's range estimate at the decision points, e.g. the range the solver assumes for them given their actions.
- **Opt-out** [Owner]: a player can hide/disable reviews entirely (per player setting, possibly toggled per table or per hand) and nothing is computed or shown unless enabled. [Proposed: setting persists in the profile; guests keep it locally]
- **Table-host option** [Proposed]: the host can disable reviews for the whole table (for example for friends who want a pure game).
- **Coverage** [Decided]: there is no solver data yet, so the first version is a **math check**, clearly labelled as such and never called GTO:
  - Facing a bet or raise: the player's equity against ranges guessed from the opponents' actions (Monte Carlo), compared with the pot odds, giving an EV for calling and a verdict (good / close call / mistake). Assumed ranges are shown so the player can disagree.
  - First in preflop: compared with a rule-of-thumb opening range for the position.
  - Bets and checks with nothing to call, and raises: informational notes only (value / bluff / free card), not rated.
  - At showdown: the opponents' shown hands and the player's equity against them street by street.
  - Later: a pluggable strategy provider so our own preflop solver (then offline-solved postflop spots) can replace the heuristics without changing the screen.
- **Display** [Decided]: when the player's hand is over, a small popup appears with a grade for the hand (the share of rated decisions that were right, a close call counting half, with a one-word label) and its most important decision. It goes away by itself, and clicking it opens the full review in a private side panel. A header switch turns reviews off (kept in the browser).
- **Implementation**: the server sends only the player's filtered event log (cut at their fold) and the review is computed in the browser, which keeps the Worker's CPU budget free and the information boundary enforced in one place (`Table.reviewDataFor`).
- Reuses trainer data and the range viewer. [Proposed]

Design implication [Proposed]: the review is computed from a per-player *view* of the hand (a log filtered to what that player could see), never from the full server hand log. This makes the information boundary enforceable by construction and testable.

## 5. History and stats - P1
- Hand history per table session, downloadable; session results (chips won/lost). [Proposed]
- Per-user stats (VPIP, PFR, ...) for logged-in users. [Proposed, P2]

## 6. Integrity - P0
- CSPRNG shuffle, hole cards sent only to their owner, no client-side trust. [Proposed]
- Basic collusion/multi-account risk is accepted for friends-only; revisit before going public. [Proposed]
