# p3poker - brand and vibe

Working brief for the name, logo, card backs and everything else that should look like one product. Written so you can design the assets and I can wire them in without guessing.

Labels as elsewhere in `docs/`: **[Owner]** you said it, **[Decided]** agreed, **[Proposed]** my suggestion, needs your yes or no.

## 1. Name

- Product name: **p3poker** [Owner]. Always one word, always lowercase, including at the start of a sentence ("p3poker is free"). [Proposed]
- "p3" is taken from the owner handle (poziomk3). [Proposed, confirm]
- What does not change: the GitHub repo, the Cloudflare Worker name, the npm scope `@poker/*` and the stored browser settings keep their old names. Renaming the Worker would create a new deployment with a new URL and lose running tables.

## 2. One-line positioning [Proposed]

> A poker night with your friends, in a browser, with a coach who only speaks up after the hand.

Two halves, one product:

| Half | Feeling | Used where |
|---|---|---|
| **Tables** | warm, social, quick, a little cheeky | lobby, table, chat, sounds |
| **Trainer and review** | calm, precise, honest about the maths | review panel, ranges, drills |

The brand sits between them: **relaxed about the company, serious about the maths.**

## 3. Vibe

**A late-night home game.** Low light, a good felt table, friends around it, gold-coloured chips, one friend who actually knows the odds and is kind about it.

Personality words [Proposed]:
- **Warm**, not slick. This is not a casino and not a fintech app.
- **Sharp**, not nerdy. Numbers are shown clearly and never lectured.
- **Playful**, in small doses: a dry joke in an empty state, a satisfying chip sound. Never confetti-and-slot-machine energy.
- **Quick**. Nothing to sign up for, nothing to wait for. The brand feels like "you're already at the table".
- **Fair**. Play money, no pressure to spend, no dark patterns.

It should feel like: a well-lit card room, brass and dark wood, plus a clean modern interface. It should not feel like: neon Vegas, crypto gambling sites, or a cartoon kids' game.

### Tone of voice

Short, friendly, plain. Second person. No hype. Examples already in the app, which set the tone:

- "Poker night, no setup."
- "Take a seat"
- "Next hand starting…"
- "Math check, not solver output"

Rules:
- Say what happened, then what to do. "You folded." not "Oops! Looks like you folded!"
- Honest about limits. The review says it is a math check; it never claims to be GTO when it is not.
- No gambling language: no "bet big", "jackpot", "lucky", "win real prizes", and no currency symbols. Chips are only chips.
- Wins are celebrated with a glow and a sound, not with shouting.

## 4. Visual identity

### Colour (what the app uses today, from `apps/web/src/styles.css`)

| Role | Name | Hex |
|---|---|---|
| Page background | night | `#0b1016` (gradient up to `#1b2a3b`) |
| Surfaces | slate | `#121a24`, `#172230` |
| Lines | steel | `#2a394b` |
| Text | paper | `#eaf0f6` |
| Secondary text | mist | `#8a9bb0` |
| **Signature accent** | **gold** | **`#f0b429`** |
| Table felt | felt | `#26a876` centre, `#14845a` mid, `#053c28` edge, under a lamp-lit highlight and a fine weave |
| Table rail | walnut | `#3a2616` with a `#7a5530` edge |
| Positive / negative / info | | `#2faa5f` / `#d24b46` / `#2f7fd1` |

Chip colours follow casino convention so players read them instantly: 1 white `#e9e9ec`, 5 red `#d23b3b`, 25 green `#25a14d`, 100 black `#25282e`, 500 purple `#7e3fb8`, 1,000 yellow `#e4b712`, 5,000 blue `#2b6fd6`, 25,000 orange `#f08a24`.

Brand rule of thumb [Proposed]: **dark night + felt green + one gold accent.** Gold is the only decorative colour. If a logo needs a second colour, use paper white.

You are free to propose a different palette for the logo and card back. Tell me and I will move the app's tokens to match.

### Typography [Proposed]
- Today: the system font (`system-ui`, Segoe UI). Fast and free.
- Wordmark: lowercase, geometric or slightly rounded sans, medium to bold weight. Friendly, not techy.
- If a web font is added later it must be free to embed (for example an OFL-licensed one) and loaded from our own files.

### Shapes and motion
- Rounded everywhere: cards, panels, pills (the UI uses 8 to 12 px radii and fully round pills).
- Soft glows for emphasis (gold for the active player and winners). No harsh drop shadows.
- Motion is quick and physical: cards fly in, chips slide, the dealer button glides. 150 to 500 ms, ease-out.

### Sound
Synthesised in the browser (no audio files, no licensing). Soft and woody: card taps, chip clicks, a two-note ping for your turn. If the brand gets a signature sound, it would be a short two-note motif.

## 5. Logo brief

Deliverables [Proposed]:

| File | What | Notes |
|---|---|---|
| `logo-mark.svg` | Symbol only | Must read at 16 px (favicon) and 512 px |
| `logo-wordmark.svg` | Mark + "p3poker" | Horizontal lockup for the top bar |
| `logo-mark-mono.svg` | One-colour version | For watermarks and tiny sizes |
| `favicon.svg` | Mark on a rounded square | I will also export `.ico` and 180 px PNG |
| `og-image.png` | 1200 x 630 social card | Mark, name, one-line positioning |

Ideas to play with, none required:
- A **"p3" monogram** where the 3 is built from a spade or club (a trefoil), or the p's bowl is a chip.
- A **spade or chip** with the monogram inside.
- Keep it **ownable**: avoid the red-spade look of big poker brands and avoid generic "ace + chips" clip art.

Constraints:
- Works on the dark background (`#0b1016`) first, and on white second.
- Readable at 16 x 16.
- One or two colours. Gold on night is the default.
- Mark has to survive being used as an avatar and at small sizes.
- No currency symbols, no dice, no playing-with-fire imagery.

## 6. Card back brief

Used on every face-down card at the table (opponents' hole cards, the deal animation, spectators' view).

| Requirement | Value |
|---|---|
| Aspect ratio | **5:7** (a poker card is 2.5 x 3.5 in). Design at 250 x 350 |
| Corners | rounded, radius about 5 percent of the width. I will clip it, so extend art to the edge |
| Border | a light inner border, about 6 px at 250 wide, so it reads on the green felt |
| **Symmetry** | **rotationally symmetric (180 degrees)** so a card cannot be told apart by orientation |
| Smallest use | about 26 x 37 px (opponents' cards). The pattern must stay clean, no fine hairlines |
| Largest use | about 60 x 84 px at table size, bigger in the lobby and on the home page |
| Colours | two or three from the palette. Gold on navy, or gold on deep green, both look right on the felt |
| Centre | room for the mark (monogram or symbol), the rest is a pattern |
| Format | SVG, flat colours, no embedded raster, no fonts (convert text to outlines) |

Today's placeholder is a blue diagonal stripe (`.card.back` in `styles.css`). It is deliberately plain so anything you make replaces it.

Optional later: a second back (for example gold on black) so players can choose a deck style. Design the first one so a second can reuse the same layout.

## 7. Other places the brand shows up

I will apply these once the logo and card back exist. If you want a say in any of them, mention it.

- Top bar: wordmark, replacing the text.
- Table: no watermark on the felt (it took space from the board and pot and looked out of place). The brand shows in the top bar, the card backs and the favicon.
- Dealer button: today a cream disc with a gold ring and "D". Could carry the mark.
- Avatars: keep the coloured initial circles.
- Browser tab: favicon and title ("p3poker").
- Link previews (when the invite link is pasted into a chat): the social card.
- Home page hero.

## 8. Do and do not

Do
- Keep the dark, warm, uncluttered look.
- Make assets from scratch or from freely licensed parts, and tell me the licence of anything not made by you.

Do not
- Copy or closely imitate another poker brand's logo, colours or card backs.
- Use real-money, casino or "win cash" imagery or wording. The product is play money only.
- Use trademarked fonts or stock art without a licence that allows commercial use. Monetization is possible later.

## 9. Hand-off

**Done (2026-12-20):** the logo, icon and card back are in `apps/web/public/brand/` (`p3poker-logo.svg`, `p3poker-icon.svg`, `p3poker-card-back.svg`) and wired into the top bar, favicon, apple-touch icon and every face-down card. Still open: the link-preview image and tags (they need the final public domain), and a one-colour mark.

Original hand-off plan, kept for reference:

Put finished files in `apps/web/public/brand/` (I will create it when the first file arrives), SVG preferred, with a short note on fonts and licences. Send me the files, or just tell me where they are, and I will:

1. Replace the top-bar text and the tab title with the real assets.
2. Replace the CSS card back with the SVG.
3. Add favicon, theme colour and link preview tags.
4. Re-check contrast and small sizes in the browser.

## 10. Open questions

1. Is "p3" from your handle, or does it mean something else? (affects tagline and how I write about it)
2. Tagline: keep the positioning line above, or do you have one?
3. Logo and card back: dark-and-gold only, or do you want a lighter variant for white backgrounds?
4. Should different card backs become a player choice later?
